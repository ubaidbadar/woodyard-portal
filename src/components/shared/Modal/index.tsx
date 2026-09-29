import withOverlayController from '../../../hoc/withOverlayController';
import ModalContent from './Modal';

const ModalController = withOverlayController(ModalContent);
const ModalPanel = ModalController.Panel;

export default ModalController;
export { ModalPanel };
export type {
  ModalControllerProps,
  ModalControls,
  ModalPanelProps,
  ModalProps,
} from './type';
