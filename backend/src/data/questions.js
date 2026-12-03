const OPEN_QUESTIONS = [
  { id: 1, kind: 'open', prompt: 'Why did you choose this course, and what did you imagine yourself doing after graduating?', maxLength: 1500 },
  { id: 2, kind: 'open', prompt: 'Tell me about something you built, fixed or figured out recently that you were proud of.', maxLength: 1500 },
  { id: 3, kind: 'open', prompt: 'When nobody is forcing you and you have free time on your phone or laptop, what do you end up doing?', maxLength: 1500 },
  { id: 4, kind: 'open', prompt: 'Which sounds most like you: making things people see and use, making things work behind the scenes, finding bugs, or setting up servers? Why?', maxLength: 1500 },
  { id: 5, kind: 'open', prompt: 'Tell me about a time you got stuck on a hard problem. What did you do?', maxLength: 1500 },
  { id: 6, kind: 'open', prompt: 'Where do you want to be in 5 years?', maxLength: 1500 },
];

const SELECT_QUESTIONS = [
  { id: 10, kind: 'select', field: 'year', prompt: 'What year are you in?', options: [1, 2, 3, 4, 5] },
  { id: 11, kind: 'select', field: 'weeklyHours', prompt: 'How many hours per week can you study?', options: [2, 5, 10, 15, 20] },
  { id: 12, kind: 'select', field: 'hasLaptop', prompt: 'Do you have a laptop?', options: [true, false] },
];

const FOLLOW_UP_QUESTIONS = {
  interest_signals: { id: 102, kind: 'open', prompt: 'Can you give one example of something you did on a computer that you enjoyed?', maxLength: 1500 },
  experience_level: { id: 101, kind: 'open', prompt: 'Have you built or fixed anything with code? Tell us about one thing, even if it was small.', maxLength: 1500 },
  work_style: { id: 105, kind: 'open', prompt: 'Would you rather work on things people see, things behind the scenes, finding bugs, or servers? Why?', maxLength: 1500 },
  goals: { id: 103, kind: 'open', prompt: 'Where would you like to be in five years: a job in Lagos, remote work, your own startup, or further study?', maxLength: 1500 },
  motivation: { id: 104, kind: 'open', prompt: 'What made you choose Software Engineering in the first place?', maxLength: 1500 },
};

module.exports = { OPEN_QUESTIONS, SELECT_QUESTIONS, FOLLOW_UP_QUESTIONS };
