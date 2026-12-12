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
    (helper as any).allStoredBrews = [];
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
