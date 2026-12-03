import { useParams, useSearchParams } from 'react-router-dom';
import AppearanceStep from '../components/builder/AppearanceStep';
import BuilderActions from '../components/builder/BuilderActions';
import BuilderHeading from '../components/builder/BuilderHeading';
import BuilderTabs from '../components/builder/BuilderTabs';
import EventDetailsStep from '../components/builder/EventDetailsStep';
import InvitationPreviewPanel from '../components/builder/InvitationPreviewPanel';
import RsvpSettingsStep from '../components/builder/RsvpSettingsStep';
import { useEventBuilder } from '../hooks/useEventBuilder';

export default function Builder() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const builder = useEventBuilder(id, params.get('template'));
  const { form, tab, existing } = builder;
  return (
    <main className="builder-page">
      <BuilderHeading existing={existing} />
      <div className="container builder-layout">
        <section className="builder-panel" aria-label="Event editor">
          <BuilderTabs
            tab={tab}
            disabled={builder.locked}
            onDetails={builder.showDetails}
            onDesign={builder.next}
          />
          {tab === 'details' && (
            <EventDetailsStep form={form} errors={builder.fieldErrors} onChange={builder.update} />
          )}
          <AppearanceStep
            form={form}
            hidden={tab !== 'design'}
            onChange={builder.update}
            onChooseTemplate={builder.chooseTemplate}
            onChooseCover={builder.chooseCoverStyle}
            onCoverImage={builder.patch}
            onUploadBusy={builder.setUploadBusy}
          />
          {tab === 'design' && (
            <RsvpSettingsStep settings={form.rsvpSettings} onToggle={builder.toggleRsvpOption} />
          )}
          <BuilderActions
            tab={tab}
            error={builder.error}
            busy={builder.busy}
            locked={builder.locked}
            published={existing?.published}
            onBack={builder.showDetails}
            onSaveDraft={() => builder.save(false)}
            onPrimary={tab === 'details' ? builder.next : () => builder.save(true)}
          />
        </section>
        <InvitationPreviewPanel form={form} onRsvp={builder.next} />
      </div>
    </main>
  );
}
