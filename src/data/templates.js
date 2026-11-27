export const templates = [
  {
    id: 'petal',
    name: 'Petal & Poetry',
    category: 'Wedding',
    description: 'Romantic blooms and understated elegance.',
    kicker: 'A DAY TO REMEMBER',
    accent: '#a56c6e',
    bg: '#f8f0eb',
    ink: '#593f43',
    pattern: 'petal',
    detail: 'A LITTLE BIT OF FOREVER',
  },
  {
    id: 'confetti',
    name: 'Color Me Happy',
    category: 'Birthday',
    description: 'Joyful shapes for the best kind of celebration.',
    kicker: 'YOU ARE INVITED!',
    accent: '#e66d56',
    bg: '#fff2d9',
    ink: '#563d43',
    pattern: 'confetti',
    detail: 'GOOD PEOPLE, GREAT MEMORIES',
  },
  {
    id: 'editorial',
    name: 'The Exchange',
    category: 'Professional',
    description: 'Clean editorial style for talks and workshops.',
    kicker: 'SAVE THE DATE',
    accent: '#426f72',
    bg: '#eaf0e9',
    ink: '#294b4c',
    pattern: 'editorial',
    detail: 'IDEAS WORTH GATHERING FOR',
  },
  {
    id: 'afterdark',
    name: 'Afterglow',
    category: 'Social',
    description: 'An atmospheric look for a night to remember.',
    kicker: 'THE NIGHT IS YOURS',
    accent: '#d0a6ef',
    bg: '#29253f',
    ink: '#fcf3ef',
    pattern: 'afterdark',
    detail: 'LET THE GOOD TIMES BEGIN',
  },
];

export const findTemplate = (id) => templates.find((t) => t.id === id) ?? templates[0];

export const eventCategories = ['Wedding', 'Birthday', 'Professional', 'Social', 'Other'];
