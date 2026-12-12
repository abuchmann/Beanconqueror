import { OrderBrewParameter } from '../../classes/parameter/orderBrewParameter';
import { UIUpdate } from '../uiUpdate';

describe('UIUpdate recipe brew order (UPDATE_16)', () => {
  let addRecipeToBrewOrder: (order: unknown) => boolean;

  beforeEach(() => {
    const update = Object.create(UIUpdate.prototype) as unknown as {
      __addRecipeToBrewOrder: (order: unknown) => boolean;
    };
    addRecipeToBrewOrder = (order) => update.__addRecipeToBrewOrder(order);
  });

  it('puts the recipe in front of all "before brew" fields', () => {
    const order = new OrderBrewParameter();
    delete (order.before as Partial<typeof order.before>).recipe;
    order.before.bean_type = 3;
    order.before.grind_size = 2;

    expect(addRecipeToBrewOrder(order)).toBeTrue();

    const others = Object.entries(order.before)
      .filter(([key]) => key !== 'recipe')
      .map(([, value]) => value);
    expect(order.before.recipe).toBeLessThan(Math.min(...others));
  });

  it('leaves an existing recipe position alone', () => {
    const order = new OrderBrewParameter();
    order.before.recipe = 7;

    expect(addRecipeToBrewOrder(order)).toBeFalse();
    expect(order.before.recipe).toBe(7);
  });

  it('copes with a missing order object', () => {
    expect(addRecipeToBrewOrder(undefined)).toBeFalse();
    expect(addRecipeToBrewOrder({})).toBeFalse();
  });

  it('starts at 0 for an empty "before" section', () => {
    const order = { before: {} as Record<string, number> };

    expect(addRecipeToBrewOrder(order)).toBeTrue();
    expect(order.before.recipe).toBe(0);
  });

  it('new installs already have the recipe first', () => {
    const order = new OrderBrewParameter();
    const others = Object.entries(order.before)
      .filter(([key]) => key !== 'recipe')
      .map(([, value]) => value);
    expect(order.before.recipe).toBeLessThan(Math.min(...others));
  });
});
