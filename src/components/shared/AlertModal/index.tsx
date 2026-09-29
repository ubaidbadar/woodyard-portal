import withOverlayController from '../../../hoc/withOverlayController';
import AlertModalContent from './AlertModal';

const AlertModalController = withOverlayController(
  AlertModalContent,
  (props, controls) => ({
    ...props,
    onConfirm: () => {
      props.onConfirm();
      controls.close();
    },
  }),
);
const AlertModalPanel = AlertModalController.Panel;

export default AlertModalController;
export { AlertModalPanel };
export type {
  AlertModalControllerProps,
  AlertModalControls,
  AlertModalPanelProps,
  AlertModalProps,
} from './type';
