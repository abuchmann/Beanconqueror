import { Recipe } from '../../classes/recipe/recipe';
import { UIRecipeHelper } from '../uiRecipeHelper';

describe('UIRecipeHelper', () => {
  let helper: UIRecipeHelper;
  let mockBrewStorage: {
    getAllEntries: jasmine.Spy;
    update: jasmine.Spy;
  };
  let mockRecipeStorage: {
    getAllEntries: jasmine.Spy;
    removeByObject: jasmine.Spy;
  };

  function recipe(
    uuid: string,
    name: string,
    overrides: Partial<Recipe> = {},
  ): Recipe {
    const r = new Recipe();
    r.config.uuid = uuid;
    r.name = name;
    r.method_of_preparation = 'prep-v60';
    Object.assign(r, overrides);
    return r;
  }

  beforeEach(() => {
    mockBrewStorage = {
      getAllEntries: jasmine.createSpy('getAllEntries').and.returnValue([]),
      update: jasmine
        .createSpy('update')
        .and.returnValue(Promise.resolve(true)),
    };
    mockRecipeStorage = {
      getAllEntries: jasmine.createSpy('getAllEntries').and.returnValue([]),
      removeByObject: jasmine
        .createSpy('removeByObject')
        .and.returnValue(Promise.resolve(true)),
    };

    helper = Object.create(UIRecipeHelper.prototype);
    (helper as any).uiBrewStorage = mockBrewStorage;
    (helper as any).uiRecipeStorage = mockRecipeStorage;
    (helper as any).uiHelper = {
      cloneData: (v: unknown) => JSON.parse(JSON.stringify(v)),
    };
    (helper as any).translate = {
      instant: (key: string) =>
        key === 'RECIPE_SECTION.COPY_SUFFIX' ? '(copy)' : key,
    };
    (helper as any).allStoredBrews = [];
  });

  describe('createDuplicate', () => {
    it('should copy parameters but reset identity, archive and favourite', () => {
      // Arrange
      const original = recipe('r-1', 'Espresso', {
        favourite: true,
        finished: true,
        grind_weight: 18,
        method_of_preparation_tools: ['tool-1'],
      });
      original.config.unix_timestamp = 123;

      // Act
      const copy = helper.createDuplicate(original);

      // Assert
      expect(copy instanceof Recipe).toBe(true);
      expect(copy.name).toBe('Espresso (copy)');
      expect(copy.config.uuid).toBe('');
      expect(copy.config.unix_timestamp).toBe(0);
      expect(copy.favourite).toBe(false);
      expect(copy.finished).toBe(false);
      expect(copy.grind_weight).toBe(18);
      expect(copy.method_of_preparation_tools).toEqual(['tool-1']);
      expect(copy.method_of_preparation_tools).not.toBe(
        original.method_of_preparation_tools,
      );
    });
  });

  describe('formatSeconds', () => {
    it('should format as m:ss', () => {
      expect(helper.formatSeconds(0)).toBe('-');
      expect(helper.formatSeconds(7)).toBe('0:07');
      expect(helper.formatSeconds(65)).toBe('1:05');
      expect(helper.formatSeconds(180)).toBe('3:00');
    });
  });

  describe('formatYield', () => {
    it('should use water amount for non-espresso preparations', () => {
      // Arrange
      const r = recipe('r-1', 'V60', {
        brew_quantity: 250,
        brew_quantity_type: 'GR' as any,
      });
      spyOn(r, 'getPreparation').and.returnValue({
        style_type: 'POUR OVER',
      } as any);

      // Act & Assert
      expect(helper.formatYield(r)).toBe('250 gr');
    });

    it('should use beverage quantity for espresso', () => {
      // Arrange
      const r = recipe('r-1', 'Espresso', {
        brew_quantity: 0,
        brew_beverage_quantity: 36,
        brew_beverage_quantity_type: 'ML' as any,
      });
      spyOn(r, 'getPreparation').and.returnValue({
        style_type: 'ESPRESSO',
      } as any);

      // Act & Assert
      expect(helper.formatYield(r)).toBe('36 ml');
    });

    it('should return a dash when not set', () => {
      // Arrange
      const r = recipe('r-1', 'Empty');
      spyOn(r, 'getPreparation').and.returnValue(undefined);

      // Act & Assert
      expect(helper.formatYield(r)).toBe('-');
    });
  });

  describe('getAllBrewsForThisRecipe', () => {
    it('should return only brews referencing the recipe', () => {
      // Arrange
      mockBrewStorage.getAllEntries.and.returnValue([
        { recipe: 'r-1' },
        { recipe: '' },
        { recipe: 'r-2' },
        { recipe: 'r-1' },
      ]);

      // Act
      const brews = helper.getAllBrewsForThisRecipe('r-1');

      // Assert
      expect(brews.length).toBe(2);
    });

    it('should return nothing for an empty uuid', () => {
      // Arrange
      mockBrewStorage.getAllEntries.and.returnValue([{ recipe: '' }]);

      // Act & Assert
      expect(helper.getAllBrewsForThisRecipe('')).toEqual([]);
    });
  });

  describe('getRecipesForBrew', () => {
    beforeEach(() => {
      mockRecipeStorage.getAllEntries.and.returnValue([
        recipe('generic-b', 'Generic B'),
        recipe('generic-a', 'generic A'),
        recipe('own', 'Own bean recipe', { bean: 'bean-1' }),
        recipe('other', 'Other bean recipe', { bean: 'bean-2' }),
        recipe('archived', 'Archived', { finished: true }),
        recipe('espresso', 'Espresso', {
          method_of_preparation: 'prep-espresso',
        }),
      ]);
    });

    it('should list bean-specific recipes first, then generic ones by name', () => {
      // Act
      const result = helper
        .getRecipesForBrew('bean-1', 'prep-v60')
        .map((r) => r.config.uuid);

      // Assert
      expect(result).toEqual(['own', 'generic-a', 'generic-b']);
    });

    it('should include recipes of every bean when no bean is chosen', () => {
      // Act
      const result = helper
        .getRecipesForBrew(undefined, 'prep-v60')
        .map((r) => r.config.uuid);

      // Assert
      expect(result).toEqual(['other', 'own', 'generic-a', 'generic-b']);
    });

    it('should include all preparations when no preparation is chosen', () => {
      // Act
      const result = helper
        .getRecipesForBrew('bean-1')
        .map((r) => r.config.uuid);

      // Assert
      expect(result).toContain('espresso');
      expect(result).not.toContain('archived');
      expect(result).not.toContain('other');
    });
  });

  describe('deleteRecipe', () => {
    it('should clear the reference on brews and remove the recipe', async () => {
      // Arrange
      const toDelete = recipe('r-1', 'To delete');
      const usedBrew = { recipe: 'r-1' };
      const otherBrew = { recipe: 'r-2' };
      mockBrewStorage.getAllEntries.and.returnValue([usedBrew, otherBrew]);

      // Act
      await helper.deleteRecipe(toDelete);

      // Assert
      expect(usedBrew.recipe).toBe('');
      expect(otherBrew.recipe).toBe('r-2');
      expect(mockBrewStorage.update).toHaveBeenCalledOnceWith(usedBrew);
      expect(mockRecipeStorage.removeByObject).toHaveBeenCalledWith(toDelete);
    });
  });
});
