type Answer = 'yes' | 'no';

export const DEAL_QUESTIONS: { id: string; question: string; flagWhen: Answer; reason: string }[] = [
  {
    id: 'riba',
    question: 'Does the deal involve interest, or any extra charged on a loan or debt (including late charges)?',
    flagWhen: 'yes',
    reason: 'Riba: an increase on a loan or debt is forbidden.',
  },
  {
    id: 'gharar',
    question: 'Is there major uncertainty about what is being sold, the price, or whether it will be delivered?',
    flagWhen: 'yes',
    reason: 'Gharar: excessive uncertainty can make a sale invalid.',
  },
  {
    id: 'ownership',
    question: 'Does the seller own the item (or is it a proper advance-order contract) before selling it?',
    flagWhen: 'no',
    reason: 'Ownership: do not sell what you do not own, outside recognised forms such as salam or istisna.',
  },
  {
    id: 'honesty',
    question: 'Is everything described truthfully, with all known defects disclosed?',
    flagWhen: 'no',
    reason: 'Honesty: hiding defects or misleading the other side is forbidden.',
  },
  {
    id: 'product',
    question: 'Does the deal involve anything Islam forbids, such as alcohol, pork or gambling?',
    flagWhen: 'yes',
    reason: 'Forbidden goods or services may not be traded or supported.',
  },
  {
    id: 'terms',
    question: 'Are the price, what is being exchanged, and the timing clearly agreed by both sides?',
    flagWhen: 'no',
    reason: 'Unclear terms lead to uncertainty and disputes. Agree them and write them down.',
  },
  {
    id: 'coercion',
    question: 'Is anyone being pressured or forced, or having their urgent need exploited?',
    flagWhen: 'yes',
    reason: 'Trade must be by the free consent of both sides.',
  },
  {
    id: 'loss-sharing',
    question: 'In a partnership or investment, is anyone who puts in money promised a fixed profit, or promised their money back whatever happens?',
    flagWhen: 'yes',
    reason: 'Partnership: those who invest share the risk of loss, so a guaranteed return is a serious problem.',
  },
];

export function checkDeal(answers: Record<string, Answer>): { complete: boolean; flags: { id: string; reason: string }[] } {
  return {
    complete: DEAL_QUESTIONS.every((q) => answers[q.id] === 'yes' || answers[q.id] === 'no'),
    flags: DEAL_QUESTIONS.filter((q) => answers[q.id] === q.flagWhen).map(({ id, reason }) => ({ id, reason })),
  };
}
