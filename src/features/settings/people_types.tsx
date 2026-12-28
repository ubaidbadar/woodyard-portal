import { typePlural } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

export default function PeopleTypes() {
  const { t } = useLanguage();
  const { everyone } = useWorkspace();
  return <SettingsFrame title={t('People types')}><Panel rows>
    {Object.entries(typePlural).map(([type, name]) => <div key={type} className="row"><span className="flex-1 font-semibold text-ink">{t(name)}</span><span className="amount text-muted">{everyone.filter((p) => p.type === type || p.extraTypes.some((extra) => extra === type)).length}</span></div>)}
    <p className="py-2.5 text-sm text-muted">{t('One person can have more than one type, like a workshop that also buys. Choose it in Add person.')}</p>
  </Panel></SettingsFrame>;
}
