import withOverlayController from '../../../hoc/withOverlayController';
import DrawerContent, { DrawerFooter } from './drawer';

const DrawerController = withOverlayController(DrawerContent);
const DrawerPanel = DrawerController.Panel;

export default DrawerController;
export { DrawerFooter, DrawerPanel };
export type {
  DrawerControllerProps,
  DrawerControls,
  DrawerFooterProps,
  DrawerPanelProps,
  DrawerProps,
  DrawerWidth,
} from './type';
