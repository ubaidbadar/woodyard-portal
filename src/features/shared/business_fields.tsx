import { useLanguage } from '../../i18n/language';
import { FaceField, FormCard, TextField } from './fields';

interface TextProps { value: string; onText: (text: string) => void }

/** The logo and the name of a business in one card: when it is made, and in Settings. */
export function LogoAndName({ base, logo, onLogo, ...name }: TextProps & { base: string; logo: string | null; onLogo: (id: string | null) => void; error?: string; autoFocus?: boolean }) {
  const { t } = useLanguage();
  return <FormCard>
    <FaceField base={base} id={logo} onChange={onLogo} logo beside={t('Logo')} />
    <TextField label={t('Business name')} placeholder="WoodYard" required {...name} />
  </FormCard>;
}

export function OfficeAddress(props: TextProps) {
  const { t } = useLanguage();
  return <TextField label={t('Office address')} placeholder={t('Street, area, city')} {...props} />;
}
