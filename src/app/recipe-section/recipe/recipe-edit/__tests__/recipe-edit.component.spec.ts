import { Recipe } from '../../../../../classes/recipe/recipe';
import { PREPARATION_STYLE_TYPE } from '../../../../../enums/preparations/preparationStyleTypes';
import { RecipeEditComponent } from '../recipe-edit.component';

describe('RecipeEditComponent', () => {
  let component: RecipeEditComponent;
  let storage: { add: jasmine.Spy; update: jasmine.Spy };
  let toast: { showInfoToast: jasmine.Spy };
  let modal: { dismiss: jasmine.Spy };

  function preparation(overrides: Record<string, unknown> = {}): any {
    return {
      style_type: PREPARATION_STYLE_TYPE.POUR_OVER,
      use_custom_parameters: false,
      manage_parameters: {},
      tools: [],
      ...overrides,
    };
  }

  function tool(uuid: string, archived = false): any {
    return { config: { uuid }, archived };
  }

  beforeEach(() => {
    storage = {
      add: jasmine.createSpy('add').and.resolveTo(true),
      update: jasmine.createSpy('update').and.resolveTo(true),
    };
    toast = { showInfoToast: jasmine.createSpy('showInfoToast') };
    modal = { dismiss: jasmine.createSpy('dismiss').and.resolveTo(true) };

    component = Object.create(RecipeEditComponent.prototype);
    Object.assign(component, {
      modalController: modal,
      uiRecipeStorage: storage,
      uiToast: toast,
      uiAnalytics: { trackEvent: jasmine.createSpy('trackEvent') },
      uiHelper: {
        cloneData: (v: unknown): unknown =>
          JSON.parse(JSON.stringify(v)) as unknown,
      },
      settings: {
        manage_parameters: {
          grind_size: true,
          mill_speed: true,
          mill_timer: true,
          coffee_first_drip_time: true,
        },
      },
      data: new Recipe(),
      isEdit: false,
    });
  });

  describe('ionViewWillEnter', () => {
    it('should edit a copy, not the passed recipe', () => {
      // Arrange
      const original = new Recipe();
      original.name = 'Original';
      component.recipe = original;

      // Act
      component.ionViewWillEnter();
      component.data.name = 'Changed';

      // Assert
      expect(component.data).not.toBe(original);
      expect(component.data instanceof Recipe).toBeTrue();
      expect(original.name).toBe('Original');
    });
  });

  describe('isValid', () => {
    it('should need a non-blank name and a preparation', () => {
      component.data.name = '   ';
      component.data.method_of_preparation = 'prep';
      expect(component.isValid()).toBeFalse();

      component.data.name = 'Name';
      component.data.method_of_preparation = '';
      expect(component.isValid()).toBeFalse();

      component.data.method_of_preparation = 'prep';
      expect(component.isValid()).toBeTrue();
    });
  });

  describe('preparationChanged', () => {
    it('should drop tools that do not belong to the new preparation', () => {
      // Arrange
      component.data.method_of_preparation_tools = ['keep', 'drop'];
      spyOn(component.data, 'getPreparation').and.returnValue(
        preparation({ tools: [tool('keep'), tool('other')] }),
      );

      // Act
      component.preparationChanged();

      // Assert
      expect(component.data.method_of_preparation_tools).toEqual(['keep']);
    });

    it('should drop all tools when no preparation is chosen', () => {
      component.data.method_of_preparation_tools = ['a'];
      spyOn(component.data, 'getPreparation').and.returnValue(undefined);

      component.preparationChanged();

      expect(component.data.method_of_preparation_tools).toEqual([]);
    });
  });

  describe('hasTools', () => {
    it('should ignore archived tools', () => {
      component.choosenPreparation = preparation({
        tools: [tool('a', true)],
      });
      expect(component.hasTools()).toBeFalse();

      component.choosenPreparation = preparation({
        tools: [tool('a', true), tool('b')],
      });
      expect(component.hasTools()).toBeTrue();
    });
  });

  describe('clear', () => {
    it('should empty the field and stop the click from opening the picker', () => {
      // Arrange
      const event = jasmine.createSpyObj('event', ['stopPropagation']);
      component.data.mill = 'mill-1';
      spyOn(component.data, 'getMill').and.returnValue(undefined);
      component.choosenMill = { name: 'old' } as any;

      // Act
      component.clear('mill', event);

      // Assert
      expect(event.stopPropagation).toHaveBeenCalled();
      expect(component.data.mill).toBe('');
      expect(component.choosenMill).toBeUndefined();
    });
  });

  describe('visibility', () => {
    it('should show every field without a preparation', () => {
      component.choosenPreparation = undefined;
      expect(component.isVisible('grind_size')).toBeTrue();
    });

    it('should use the global settings for a preparation without custom parameters', () => {
      component.choosenPreparation = preparation();
      (component.settings.manage_parameters as any).grind_size = false;
      expect(component.isVisible('grind_size')).toBeFalse();
    });

    it('should use the preparation parameters when it has custom ones', () => {
      component.choosenPreparation = preparation({
        use_custom_parameters: true,
        manage_parameters: { grind_size: true },
      });
      (component.settings.manage_parameters as any).grind_size = false;
      expect(component.isVisible('grind_size')).toBeTrue();
    });

    it('should hide mill speed and timer when the mill lacks them', () => {
      component.choosenPreparation = preparation();
      component.choosenMill = {
        has_adjustable_speed: false,
        has_timer: false,
      } as any;
      expect(component.isMillSpeedVisible()).toBeFalse();
      expect(component.isMillTimerVisible()).toBeFalse();

      component.choosenMill = undefined;
      expect(component.isMillSpeedVisible()).toBeTrue();
      expect(component.isMillTimerVisible()).toBeTrue();
    });

    it('should show first drip only for espresso, unless the preparation says otherwise', () => {
      component.choosenPreparation = preparation();
      expect(component.isFirstDripVisible()).toBeFalse();

      component.choosenPreparation = preparation({
        style_type: PREPARATION_STYLE_TYPE.ESPRESSO,
      });
      expect(component.isFirstDripVisible()).toBeTrue();

      component.choosenPreparation = preparation({
        use_custom_parameters: true,
        manage_parameters: { coffee_first_drip_time: true },
      });
      expect(component.isFirstDripVisible()).toBeTrue();
    });
  });

  describe('timers', () => {
    it('should store seconds and milliseconds from the timer', () => {
      const timer = { getSeconds: () => 150, getMilliseconds: () => 250 };

      component.timeChanged(timer as any, 'brew_time');

      expect(component.data.brew_time).toBe(150);
      expect(component.data.brew_time_milliseconds).toBe(250);
    });

    it('should fall back to zero milliseconds', () => {
      const timer = { getSeconds: () => 30, getMilliseconds: () => undefined };

      component.timeChanged(timer as any, 'coffee_blooming_time');

      expect(component.data.coffee_blooming_time_milliseconds).toBe(0);
    });

    it('should load the stored time into a timer once it is created', async () => {
      // Arrange
      component.data.mill_timer = 12;
      component.data.mill_timer_milliseconds = 500;
      const timer = jasmine.createSpyObj('timer', ['setTime']);

      // Act
      component.millTimer = timer;
      await Promise.resolve();

      // Assert
      expect(timer.setTime).toHaveBeenCalledWith(12, 500);
    });
  });

  describe('save', () => {
    beforeEach(() => {
      component.data.name = '  Hoffmann V60  ';
      component.data.method_of_preparation = 'prep';
    });

    it('should add a new recipe with a trimmed name and close', async () => {
      await component.save();

      expect(storage.add).toHaveBeenCalledWith(component.data);
      expect(storage.update).not.toHaveBeenCalled();
      expect(component.data.name).toBe('Hoffmann V60');
      expect(toast.showInfoToast).toHaveBeenCalledWith(
        'RECIPE_SECTION.TOAST_ADDED',
      );
      expect(modal.dismiss).toHaveBeenCalled();
    });

    it('should update in edit mode', async () => {
      component.isEdit = true;

      await component.save();

      expect(storage.update).toHaveBeenCalledWith(component.data);
      expect(storage.add).not.toHaveBeenCalled();
      expect(toast.showInfoToast).toHaveBeenCalledWith(
        'RECIPE_SECTION.TOAST_EDITED',
      );
    });

    it('should not save an invalid recipe', async () => {
      component.data.name = '';

      await component.save();

      expect(storage.add).not.toHaveBeenCalled();
      expect(modal.dismiss).not.toHaveBeenCalled();
    });
  });
});
