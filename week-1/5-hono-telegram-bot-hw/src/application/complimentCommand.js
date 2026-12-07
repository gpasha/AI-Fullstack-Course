export const COMPLIMENTS = [
  'Ты сегодня отлично выглядишь!',
  'У тебя отличное чувство юмора!',
  'Ты очень внимательный собеседник.',
  'Ты умеешь вдохновлять окружающих.',
  'У тебя прекрасный вкус.',
  'Ты справляешься даже со сложными задачами.',
  'С тобой приятно общаться.',
  'Ты заслуживаешь большего, чем просто хорошего дня.',
  'Твоя энергия заряжает других.',
  'Ты молодец!',
];

export function pickCompliment(random = Math.random) {
  const index = Math.floor(random() * COMPLIMENTS.length);
  return COMPLIMENTS[Math.max(0, Math.min(COMPLIMENTS.length - 1, index))];
}

export function createComplimentCommand({ sendMessage, random = Math.random }) {
  return async function execute({ chatId }) {
    return sendMessage(chatId, pickCompliment(random));
  };
}
