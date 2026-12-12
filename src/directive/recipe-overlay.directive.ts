import {
  Directive,
  DoCheck,
  ElementRef,
  HostListener,
  inject,
  Input,
} from '@angular/core';
import { NgModel } from '@angular/forms';

import { ModalController } from '@ionic/angular/standalone';

import { RecipeModalSelectComponent } from '../app/recipe-section/recipe/recipe-modal-select/recipe-modal-select.component';
import { Recipe } from '../classes/recipe/recipe';
import { UIRecipeStorage } from '../services/uiRecipeStorage';

@Directive({ selector: '[ngModel][recipe-overlay]' })
export class RecipeOverlayDirective implements DoCheck {
  private readonly model = inject(NgModel);
  private readonly modalController = inject(ModalController);
  private el = inject(ElementRef);
  private uiRecipeStorage = inject(UIRecipeStorage);

  private oldModelValue: any = undefined;
  // Dash-cased aliases match the other *-overlay directives used in templates.
  /* eslint-disable @angular-eslint/no-input-rename */
  @Input('multiple') public multipleSelect: boolean;
  @Input('show-finished') public showFinished: boolean;
  @Input('bean-id') public beanId: string;
  @Input('preparation-id') public preparationId: string;
  /* eslint-enable @angular-eslint/no-input-rename */

  @HostListener('click', ['$event', '$event.target'])
  public async click(_event, _target) {
    _event.cancelBubble = true;
    _event.preventDefault();
    _event.stopImmediatePropagation();
    _event.stopPropagation();

    let selectedValues: string[] = [];
    if (typeof this.model.control.value === 'string') {
      selectedValues.push(this.model.control.value);
    } else {
      if (this.model?.control.value) {
        selectedValues = [...this.model.control.value];
      }
    }
    const modal = await this.modalController.create({
      component: RecipeModalSelectComponent,
      componentProps: {
        multiple: this.multipleSelect,
        selectedValues: selectedValues,
        showFinished: this.showFinished,
        beanId: this.beanId,
        preparationId: this.preparationId,
      },
      id: RecipeModalSelectComponent.COMPONENT_ID,
      showBackdrop: true,
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    if (data !== undefined && data.selected_values.length > 0) {
      if (this.multipleSelect) {
        this.model.control.setValue(data.selected_values);
        this.__generateOutputText(data.selected_values);
      } else {
        this.model.control.setValue(data.selected_values[0]);
        this.__generateOutputText(data.selected_values[0]);
      }
      _event.target.selectedText = data.selected_text;
    }
  }

  public ngDoCheck(): void {
    try {
      if (this.oldModelValue !== this.model.model) {
        this.oldModelValue = this.model.model;
        this.__generateOutputText(this.model.model);
      }
    } catch {
      // Model not ready yet, the next change detection run will retry.
    }
  }

  private __generateOutputText(_uuid: string | string[]) {
    if (!_uuid || (Array.isArray(_uuid) && _uuid.length === 0)) {
      this.el.nativeElement.selectedText = '';
      return;
    }
    let generatedText = '';
    if (typeof _uuid === 'string') {
      const obj: Recipe = this.uiRecipeStorage.getByUUID(_uuid);
      generatedText = this.__generateTextByObj(obj);
    } else {
      for (const uuid of _uuid) {
        const obj: Recipe = this.uiRecipeStorage.getByUUID(uuid);
        generatedText += this.__generateTextByObj(obj) + ', ';
      }
      generatedText = generatedText.substr(0, generatedText.lastIndexOf(', '));
    }
    this.el.nativeElement.selectedText = generatedText;
  }

  private __generateTextByObj(_obj: Recipe): string {
    const generatedText: string = _obj ? `${_obj.name}` : '';
    return generatedText;
  }
}
