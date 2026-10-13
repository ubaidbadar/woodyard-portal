import { Input, Modal, Toggle, toast } from '../../ui';
import type { DemoOverlayProps } from './types';

export default function RoomConfigModal({ component }: DemoOverlayProps) {
  return (
    <Modal
      component={component}
      title="Spatial Room Configuration"
      footer={(close) => (
        <>
          <button type="button" className="btn btn-ghost" onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              close();
              toast.success('Configuration saved successfully');
            }}
          >
            Save Parameters
          </button>
        </>
      )}
    >
      <div className="space-y-3 text-sm text-body">
        <p>Configure simulated room dimensions, reflection damping, and convolution reverb targets.</p>
        <Input label="Room Reverberation Time (RT60)" defaultValue="1.4s" />
        <Toggle label="Enable early reflection clustering" defaultChecked />
      </div>
    </Modal>
  );
}
