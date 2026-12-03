import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Event, RSVP, Notification, Contact, Task, User, Session } from '../src/models/index.js';
import { parse, registration, eventInput, rsvpInput } from '../src/validators/index.js';
import { configuration } from '../src/config/env.js';
const config={origin:'http://localhost:5173',accessSecret:'a'.repeat(40),refreshSecret:'b'.repeat(40),production:false};
const owner='507f1f77bcf86cd799439011', id='507f191e810c19729de860ea';
const token=jwt.sign({},config.accessSecret,{subject:owner,issuer:'planora',audience:'planora-client',expiresIn:'15m'});
const authorization=`Bearer ${token}`;
const event={_id:id,id,organizerId:owner,slug:'party',title:'Party',category:'Birthday',description:'Cake',date:'2027-01-01',time:'18:00',timezone:'Asia/Phnom_Penh',location:'Garden',host:'Alex',capacity:2,attending:0,templateId:'confetti',accentColor:'#e66d56',published:true,rsvpSettings:{guestCount:true,dietary:false,message:true}};
const response={name:'John',email:'john@example.com',status:'going',guestCount:2};
const query=value=>({session:()=>Promise.resolve(value),select:()=>Promise.resolve(value)});
beforeEach(() => mock.method(User, 'findById', () => ({ select: async () => ({ _id: owner, authVersion: 0 }) })));
afterEach(()=>mock.restoreAll());
test('startup rejects missing or weak secrets',()=>{assert.throws(()=>configuration({}),/MONGODB_URI/);assert.throws(()=>configuration({MONGODB_URI:'mongo',CLIENT_URL:config.origin,JWT_ACCESS_SECRET:'short',JWT_REFRESH_SECRET:'long'}),/32/);});
test('registration rejects invalid emails and short passwords',()=>{assert.throws(()=>parse(registration,{name:'A',email:'bad',password:'short'}));assert.equal(parse(registration,{name:'Alex',email:'A@example.com',password:'secure-password'}).email,'a@example.com');});
test('template customization is validated and client ownership is stripped',()=>{const data=parse(eventInput,{...event,organizerId:'attacker',accentColor:'#456f82'});assert.equal(data.accentColor,'#456f82');assert.equal(data.organizerId,undefined);assert.throws(()=>parse(eventInput,{...event,timezone:'invalid'}));assert.throws(()=>parse(eventInput,{...event,coverImage:'data:image/png;base64,xxx'}));});
test('RSVP validation rejects fractional guests and unknown statuses',()=>{assert.throws(()=>parse(rsvpInput,{...response,guestCount:1.5}));assert.throws(()=>parse(rsvpInput,{...response,status:'other'}));});
test('organizer endpoints require authentication',async()=>{await request(createApp(config)).get('/api/events').expect(401);});
test('forged tokens are rejected',async()=>{await request(createApp(config)).get('/api/events').set('Authorization','Bearer fake').expect(401);});
test('malformed IDs fail before database access',async()=>{await request(createApp(config)).get('/api/events/bad').set('Authorization',authorization).expect(400);});
test('RSVP list verifies event ownership',async()=>{let filter;mock.method(Event,'findOne',async value=>{filter=value;return null;});await request(createApp(config)).get(`/api/events/${id}/rsvps`).set('Authorization',authorization).expect(404);assert.equal(filter.organizerId,owner);});
test('event creation assigns organizer from verified session',async()=>{let saved;mock.method(Event,'create',async value=>{saved=value;return {...value,id};});await request(createApp(config)).post('/api/events').set('Authorization',authorization).send({...event,organizerId:'attacker'}).expect(201);assert.equal(saved.organizerId,owner);assert.ok(saved.slug);});
test('event editing cannot lower capacity below attendance',async()=>{let filter;mock.method(Event,'findOneAndUpdate',async value=>{filter=value;return null;});await request(createApp(config)).patch(`/api/events/${id}`).set('Authorization',authorization).send(event).expect(409);assert.equal(filter.organizerId,owner);assert.deepEqual(filter.attending,{$lte:2});});
test('public invitations expose no organizer ID or RSVP list',async()=>{let selected;mock.method(Event,'findOne',()=>({select:async projection=>{selected=projection;return {title:event.title,slug:event.slug};}}));const res=await request(createApp(config)).get('/api/public/events/party').expect(200);assert.match(selected,/-organizerId/);assert.equal(res.body.data.organizerId,undefined);assert.equal(res.body.data.rsvps,undefined);});
function rsvpMocks({duplicate=false,capacity=true,deadline=''}={}) {const effects={};mock.method(mongoose.connection,'transaction',async callback=>callback({}));mock.method(Event,'findOne',()=>query({...event,rsvpDeadline:deadline}));mock.method(RSVP,'findOne',()=>query(duplicate?response:null));mock.method(Event,'updateOne',async(filter,update)=>{effects.filter=filter;effects.increment=update.$inc.attending;return {matchedCount:capacity?1:0};});mock.method(RSVP,'create',async values=>{effects.rsvp=values[0];return [{...values[0],id:'rsvp'}];});mock.method(Notification,'create',async values=>{effects.notification=values[0];return values;});return effects;}
test('RSVP reserves capacity and creates an organizer notification in a transaction',async()=>{const effects=rsvpMocks();await request(createApp(config)).post('/api/public/events/party/rsvps').send(response).expect(201);assert.equal(effects.increment,2);assert.deepEqual(effects.filter.attending,{$lte:0});assert.equal(effects.notification.organizerId,owner);assert.match(effects.notification.message,/John.*2 guests/);assert.equal(effects.rsvp.dietary,'');});
test('duplicate RSVP cannot overwrite a guest response',async()=>{const effects=rsvpMocks({duplicate:true});await request(createApp(config)).post('/api/public/events/party/rsvps').send(response).expect(409);assert.equal(effects.increment,undefined);assert.equal(effects.notification,undefined);});
test('full event refuses RSVP without creating notification',async()=>{const effects=rsvpMocks({capacity:false});await request(createApp(config)).post('/api/public/events/party/rsvps').send(response).expect(409);assert.equal(effects.notification,undefined);});
test('RSVP deadline is enforced',async()=>{const effects=rsvpMocks({deadline:'2020-01-01T00:00:00.000Z'});await request(createApp(config)).post('/api/public/events/party/rsvps').send(response).expect(409);assert.equal(effects.increment,undefined);});
test('maybe responses consume no capacity',async()=>{const effects=rsvpMocks();await request(createApp(config)).post('/api/public/events/party/rsvps').send({...response,status:'maybe'}).expect(201);assert.equal(effects.increment,0);});
test('task creation checks ownership and trims title',async()=>{mock.method(Event,'findOne',async()=>event);let saved;mock.method(Task,'create',async data=>{saved=data;return {...data,id:'task'};});await request(createApp(config)).post(`/api/events/${id}/tasks`).set('Authorization',authorization).send({title:'  Book venue  '}).expect(201);assert.equal(saved.title,'Book venue');assert.equal(saved.eventId,id);});
test('task editing checks its owning event',async()=>{mock.method(Task,'findById',async()=>({eventId:id}));mock.method(Event,'findOne',async()=>null);await request(createApp(config)).patch(`/api/tasks/${id}`).set('Authorization',authorization).send({title:'Changed',done:true}).expect(404);});
test('contact validates input and honeypot before saving',async()=>{let stored=false;mock.method(Contact,'create',async()=>{stored=true;});await request(createApp(config)).post('/api/contact').send({name:'A',email:'bad',subject:'Hi',message:'Hello'}).expect(400);assert.equal(stored,false);await request(createApp(config)).post('/api/contact').send({name:'A',email:'a@example.com',subject:'Hi',message:'Hello',website:'spam'}).expect(400);});
test('contact success requires persistence',async()=>{let stored;mock.method(Contact,'create',async data=>{stored=data;});await request(createApp(config)).post('/api/contact').send({name:'Alex',email:'a@example.com',subject:'Hello',message:'A useful suggestion'}).expect(201);assert.equal(stored.message,'A useful suggestion');});
test('cookie-authenticated actions require the configured origin',async()=>{await request(createApp(config)).post('/api/auth/logout').expect(403);});
test('logout revokes the stored refresh token',async()=>{let filter;mock.method(Session,'deleteOne',async value=>{filter=value;});const res=await request(createApp(config)).post('/api/auth/logout').set('Origin',config.origin).set('Cookie','planora_refresh=example').expect(204);assert.equal(filter.tokenHash.length,64);assert.match(res.headers['set-cookie'][0],/HttpOnly/);});
test('notification access is scoped to the signed in organizer',async()=>{let filter;mock.method(Notification,'findOneAndUpdate',async value=>{filter=value;return null;});await request(createApp(config)).patch(`/api/notifications/${id}/read`).set('Authorization',authorization).send({read:true}).expect(404);assert.equal(filter.organizerId,owner);});
test('server errors are sanitized for the client',async()=>{mock.method(User,'findOne',()=>({select:async()=>{throw new Error('private database credential');}}));const result=await request(createApp(config)).post('/api/auth/login').set('Origin',config.origin).send({email:'a@example.com',password:'correct-length-password'}).expect(500);assert.doesNotMatch(result.text,/credential/);});
test('registration hashes the password and issues HttpOnly refresh cookies',async()=>{let saved;mock.method(User,'create',async value=>{saved=value;return {...value,_id:owner};});mock.method(Session,'create',async values=>values);const res=await request(createApp(config)).post('/api/auth/register').set('Origin',config.origin).send({name:'Alex',email:'alex@example.com',password:'a-strong-password'}).expect(201);assert.match(saved.passwordHash,/^\$2[aby]\$/);assert.equal(saved.password,undefined);assert.equal(res.body.data.user.passwordHash,undefined);assert.ok(res.body.data.accessToken);assert.match(res.headers['set-cookie'][0],/HttpOnly/);assert.match(res.headers['set-cookie'][0],/SameSite=Strict/);});
test('refresh consumes the old token and stores its replacement',async()=>{mock.method(mongoose.connection,'transaction',async callback=>callback({}));let revoked,created;mock.method(Session,'findOneAndDelete',async filter=>{revoked=filter;return {userId:owner};});mock.method(User,'findById',()=>query({_id:owner,name:'Alex',email:'alex@example.com'}));mock.method(Session,'create',async values=>{created=values[0];return values;});const refresh=jwt.sign({},config.refreshSecret,{subject:owner,issuer:'planora',audience:'planora-client',expiresIn:'7d'});await request(createApp(config)).post('/api/auth/refresh').set('Origin',config.origin).set('Cookie',`planora_refresh=${refresh}`).expect(200);assert.notEqual(revoked.tokenHash,created.tokenHash);assert.equal(String(created.userId),owner);});
test('a revoked refresh token cannot be replayed',async()=>{mock.method(mongoose.connection,'transaction',async callback=>callback({}));mock.method(Session,'findOneAndDelete',async()=>null);const refresh=jwt.sign({},config.refreshSecret,{subject:owner,issuer:'planora',audience:'planora-client',expiresIn:'7d'});await request(createApp(config)).post('/api/auth/refresh').set('Origin',config.origin).set('Cookie',`planora_refresh=${refresh}`).expect(401);});
test('login succeeds only after checking the stored password hash',async()=>{const {default:bcrypt}=await import('bcryptjs');const passwordHash=await bcrypt.hash('a-strong-password',4);mock.method(User,'findOne',()=>query({_id:owner,name:'Alex',email:'alex@example.com',passwordHash}));mock.method(Session,'create',async values=>values);const app=createApp(config);await request(app).post('/api/auth/login').set('Origin',config.origin).send({email:'alex@example.com',password:'wrong-but-long-enough'}).expect(401);const result=await request(app).post('/api/auth/login').set('Origin',config.origin).send({email:'alex@example.com',password:'a-strong-password'}).expect(200);assert.equal(result.body.data.user.name,'Alex');assert.equal(result.body.data.user.passwordHash,undefined);});
test('unpublished and missing public events return 404',async()=>{let filter;mock.method(Event,'findOne',value=>{filter=value;return query(null);});await request(createApp(config)).get('/api/public/events/missing').expect(404);assert.equal(filter.published,true);});
test('authorized task update persists completion and deletion',async()=>{let saved=false,removed=false;const task={eventId:id,title:'Original',done:false,save:async()=>{saved=true;},deleteOne:async()=>{removed=true;}};mock.method(Task,'findById',async()=>task);mock.method(Event,'findOne',async()=>event);const app=createApp(config);await request(app).patch(`/api/tasks/${id}`).set('Authorization',authorization).send({title:'Book venue',done:true}).expect(200);assert.equal(saved,true);assert.equal(task.done,true);await request(app).delete(`/api/tasks/${id}`).set('Authorization',authorization).expect(204);assert.equal(removed,true);});

test('structured values cannot become identifiers or query operands', async () => {
  const app = createApp(config);
  const objectValue = { $ne: null };
  for (const field of ['coverImageId', 'capacity', 'coverImage']) {
    assert.equal(eventInput.safeParse({ ...event, [field]: objectValue }).success, false);
  }
  assert.equal(rsvpInput.safeParse({ ...response, email: objectValue }).success, false);
  await request(app).get('/api/events/not-an-id/rsvps').set('Authorization', authorization).expect(400);
  for (const path of ['/tasks/not-an-id', '/notifications/not-an-id/read']) {
    await request(app).patch('/api' + path).set('Authorization', authorization).expect(400);
  }
  await request(app).patch('/api/notifications/' + id + '/read').set('Authorization', authorization)
    .send({ read: objectValue }).expect(400);
});

test('authenticated tokens require a scalar ObjectId subject before user lookup', async () => {
  const lookup = User.findById.mock.callCount();
  const malformed = jwt.sign({ sub: { unexpected: true } }, config.accessSecret,
    { issuer: 'planora', audience: 'planora-client', expiresIn: '1m' });
  await request(createApp(config)).get('/api/events').set('Authorization', 'Bearer ' + malformed).expect(401);
  assert.equal(User.findById.mock.callCount(), lookup);
});

test('draft restore keeps editable data only and demo storage validates records', async () => {
  const { restoreDraft, demoState } = await import('../../src/utils/storedEvents.js');
  assert.deepEqual(restoreDraft(null), {});
  assert.deepEqual(restoreDraft({ title: 'My draft', capacity: '20', id: owner, published: true,
    coverImage: 'javascript:void(0)', coverPreview: 'untrusted', rsvpSettings: [] }),
  { title: 'My draft', capacity: '20' });
  const state = { events: [event], rsvps: [], tasks: [] };
  assert.ok(demoState.safeParse(state).success);
  assert.equal(demoState.safeParse({ ...state, tasks: [null] }).success, false);
  assert.equal(demoState.safeParse({ ...state, events: [{ ...event, slug: '../private' }] }).success, false);
});
