import withOverlayController from '../../../hoc/withOverlayController';
import BottomSheetContent from './BottomSheet';

const BottomSheetController = withOverlayController(BottomSheetContent);
const BottomSheetPanel = BottomSheetController.Panel;

export default BottomSheetController;
export { BottomSheetPanel };
export type {
  BottomSheetControllerProps,
  BottomSheetControls,
  BottomSheetPanelProps,
  BottomSheetProps,
} from './type';
