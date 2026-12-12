import { BREW_QUANTITY_TYPES_ENUM } from '../../enums/brews/brewQuantityTypes';
import { IReferenceGraph } from '../brew/iReferenceGraph';
import { IConfig } from '../objectConfig/iObjectConfig';

/**
 * A reusable set of brew parameters.
 * Parameter property names intentionally match IBrew, so values can be copied
 * between brews and recipes (see RECIPE_BREW_FIELDS).
 */
export interface IRecipe {
  name: string;
  note: string;
  /** Free-text brewing instructions, e.g. a pour schedule */
  instructions: string;
  favourite: boolean;
  finished: boolean;
  config: IConfig;

  /** UUID - required */
  method_of_preparation: string;
  /** UUID - empty for a generic recipe usable with any bean */
  bean: string;
  /** UUID */
  mill: string;
  /** UUID */
  water: string;
  /** UUIDs */
  method_of_preparation_tools: Array<string>;

  grind_size: string;
  grind_weight: number;
  mill_speed: number;
  mill_timer: number;
  mill_timer_milliseconds: number;
  pressure_profile: string;
  brew_temperature: number;
  brew_temperature_time: number;
  brew_temperature_time_milliseconds: number;
  brew_time: number;
  brew_time_milliseconds: number;
  brew_quantity: number;
  brew_quantity_type: BREW_QUANTITY_TYPES_ENUM;
  brew_beverage_quantity: number;
  brew_beverage_quantity_type: BREW_QUANTITY_TYPES_ENUM;
  bean_weight_in: number;
  coffee_type: string;
  coffee_concentration: string;
  coffee_first_drip_time: number;
  coffee_first_drip_time_milliseconds: number;
  coffee_blooming_time: number;
  coffee_blooming_time_milliseconds: number;
  vessel_name: string;
  vessel_weight: number;

  reference_flow_profile: IReferenceGraph;
}
