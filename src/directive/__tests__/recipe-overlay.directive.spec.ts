import { RecipeOverlayDirective } from '../recipe-overlay.directive';

describe('RecipeOverlayDirective', () => {
  let directive: RecipeOverlayDirective;
  let element: { selectedText?: string };
  let control: { value: any; setValue: jasmine.Spy };
  let model: { control: typeof control; model: any };
  let create: jasmine.Spy;
  let modalResult: any;

  const names: Record<string, string> = { r1: 'Hoffmann', r2: 'Rao' };

  function clickEvent(): any {
    return {
      target: element,
      preventDefault: () => undefined,
      stopImmediatePropagation: () => undefined,
      stopPropagation: () => undefined,
    };
  }

  beforeEach(() => {
    element = {};
    control = {
      value: '',
      setValue: jasmine.createSpy('setValue').and.callFake((v) => {
        control.value = v;
        model.model = v;
      }),
    };
    model = { control, model: '' };
    modalResult = undefined;
    create = jasmine.createSpy('create').and.callFake(async () => ({
      present: async () => undefined,
      onWillDismiss: async () => ({ data: modalResult }),
    }));

    directive = Object.create(RecipeOverlayDirective.prototype);
    Object.assign(directive, {
      model,
      el: { nativeElement: element },
      modalController: { create },
      uiRecipeStorage: {
        getByUUID: (uuid: string) =>
          names[uuid] ? { name: names[uuid] } : undefined,
      },
      oldModelValue: undefined,
    });
  });

  it('should show the recipe name for the model value', () => {
    model.model = 'r1';

    directive.ngDoCheck();

    expect(element.selectedText).toBe('Hoffmann');
  });

  it('should clear the text when the model is emptied', () => {
    model.model = 'r1';
    directive.ngDoCheck();

    model.model = '';
    directive.ngDoCheck();

    expect(element.selectedText).toBe('');
  });

  it('should join names for several values and skip unknown ones', () => {
    model.model = ['r1', 'r2'];
    directive.ngDoCheck();
    expect(element.selectedText).toBe('Hoffmann, Rao');

    model.model = ['missing'];
    directive.ngDoCheck();
    expect(element.selectedText).toBe('');
  });

  it('should pass the bean filter and current value to the picker', async () => {
    directive.beanId = 'bean-1';
    control.value = 'r1';

    await directive.click(clickEvent(), element);

    const props = create.calls.mostRecent().args[0].componentProps;
    expect(props.beanId).toBe('bean-1');
    expect(props.selectedValues).toEqual(['r1']);
  });

  it('should set the model once with the picked recipe', async () => {
    modalResult = { selected_values: ['r2'], selected_text: 'Rao' };

    await directive.click(clickEvent(), element);

    expect(control.setValue).toHaveBeenCalledTimes(1);
    expect(control.setValue).toHaveBeenCalledWith('r2');
    expect(element.selectedText).toBe('Rao');
  });

  it('should leave the model alone when the picker is cancelled', async () => {
    modalResult = undefined;

    await directive.click(clickEvent(), element);

    expect(control.setValue).not.toHaveBeenCalled();
  });
});
