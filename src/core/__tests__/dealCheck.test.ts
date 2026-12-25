import { checkDeal, DEAL_QUESTIONS } from '../dealCheck';

type Answers = Record<string, 'yes' | 'no'>;
const clean: Answers = Object.fromEntries(DEAL_QUESTIONS.map((q) => [q.id, q.flagWhen === 'yes' ? 'no' : 'yes']));

describe('checkDeal', () => {
  it('covers the eight topics', () => {
    expect(DEAL_QUESTIONS.map((q) => q.id)).toEqual([
      'riba', 'gharar', 'ownership', 'honesty', 'product', 'terms', 'coercion', 'loss-sharing',
    ]);
  });
  it('is incomplete until every question is answered', () => {
    expect(checkDeal({})).toEqual({ complete: false, flags: [] });
    const partial = { ...clean };
    delete partial.riba;
    expect(checkDeal(partial).complete).toBe(false);
  });
  it('raises no flags on a clean deal', () => {
    expect(checkDeal(clean)).toEqual({ complete: true, flags: [] });
  });
  it.each(DEAL_QUESTIONS)('flags $id with its reason', ({ id, flagWhen, reason }) => {
    expect(checkDeal({ ...clean, [id]: flagWhen })).toEqual({ complete: true, flags: [{ id, reason }] });
  });
  it('never uses the word halal', () => {
    expect(JSON.stringify(DEAL_QUESTIONS).toLowerCase()).not.toContain('halal');
  });
});
