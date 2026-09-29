import { useState, useTransition } from 'react';
import {
  Search,
  Mail,
  Lock,
  Sparkles,
  Heart,
  Share2,
  Trash2,
  Edit,
  ExternalLink,
  ChevronRight,
  Send,
  AlertCircle,
} from 'lucide-react';

import {
  AccentWord,
  Accordion,
  AlertModalPanel,
  Avatar,
  Badge,
  BottomSheetPanel,
  Button,
  Calendar,
  Card,
  Checkbox,
  ChecklistItem,
  ConfirmModal,
  DatePicker,
  DrawerPanel,
  DropdownMenu,
  ErrorBoundary,
  ExpandableText,
  FloatingElement,
  IconButton,
  InfoCard,
  Input,
  Label,
  ModalPanel,
  PasswordInput,
  Pill,
  ProgressBar,
  Radio,
  SegmentedControl,
  Select,
  Tabs,
  Tag,
  Textarea,
  Toggle,
  Tooltip,
  toast,
} from './components/shared';

import { useAuth } from './context/auth';
import useBreakpoints from './hooks/useBreakpoints';

// Buggy component specifically for testing the ErrorBoundary in action
function BuggyWidget({ shouldCrash }: { shouldCrash: boolean }) {
  if (shouldCrash) {
    throw new Error('This is a simulated rendering crash to verify ErrorBoundary resilience!');
  }
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-xs font-medium text-green-800">
      Widget rendering healthy and nominal.
    </div>
  );
}

export default function App() {
  const auth = useAuth();
  const breakpoints = useBreakpoints();
  const [, startTransition] = useTransition();

  // Overlay state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);

  // Form states
  const [username, setUsername] = useState('elenarossi');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('supersecret123');
  const [bio, setBio] = useState('Curating exceptional auditory experiences with precision.');
  const [category, setCategory] = useState('acoustic');
  const [agreed, setAgreed] = useState(true);
  const [radioValue, setRadioValue] = useState('pro');
  const [notifications, setNotifications] = useState(true);
  const [selectedSegment, setSelectedSegment] = useState('Weekly');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString());
  const [calendarDate, setCalendarDate] = useState<Date | undefined>(new Date());
  const [activePill, setActivePill] = useState('Classical');
  const [progressVal, setProgressVal] = useState(68);

  // Error boundary test state
  const [crashWidget, setCrashWidget] = useState(false);

  return (
    <div className="min-h-screen bg-cream font-sans text-ink selection:bg-gold/20">
      {/* Top Banner / Navbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-serif text-2xl font-bold tracking-tight text-ink">
              Tonora <AccentWord>Design System</AccentWord>
            </span>
            <Badge variant="secondary" pill>
              React 19.x Ready
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Tooltip content="Current active viewport breakpoints" position="bottom">
              <span className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-mono text-muted">
                {breakpoints.width}px [{breakpoints.sm ? 'SM ' : ''}
                {breakpoints.md ? 'MD ' : ''}
                {breakpoints.lg ? 'LG ' : ''}
                {breakpoints.xl ? 'XL' : ''}]
              </span>
            </Tooltip>

            <DropdownMenu
              items={[
                {
                  label: 'View Project Documentation',
                  icon: ExternalLink,
                  onClick: () => toast.info('Navigating to documentation...'),
                },
                {
                  label: 'Simulate User Login',
                  icon: Sparkles,
                  onClick: () => {
                    auth.setAuth(
                      {
                        id: 'usr_123',
                        name: 'Elena Rossi',
                        email: 'elena@tonora.audio',
                      },
                      'mock_jwt_token_react19',
                    );
                    toast.success('Logged in as Elena Rossi');
                  },
                },
                {
                  label: 'Log Out User',
                  icon: Trash2,
                  danger: true,
                  onClick: () => {
                    auth.logout();
                    toast.warning('User session terminated');
                  },
                },
              ]}
            />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl border border-border bg-hero p-6 sm:p-10 shadow-tonora">
          <div className="max-w-2xl space-y-4">
            <Tag>Component & Pattern Showcase</Tag>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              Modern, Clean & Responsive <AccentWord>Components</AccentWord>
            </h1>
            <p className="text-base text-text sm:text-lg">
              Every component below has been refactored for React 19: ref forwarding, direct Context,
              elimination of state synchronization effects, form action status integration, and strict
              accessibility.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                variant="primary"
                onClick={() => toast.success('Welcome to the modernized Tonora frontend!')}
                icon={Sparkles}
              >
                Trigger Toast
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsModalOpen(true)}
              >
                Open Demo Modal
              </Button>
              <Button
                variant="premium"
                onClick={() => setIsDrawerOpen(true)}
              >
                Open Drawer
              </Button>
            </div>
          </div>

          <FloatingElement x="80%" y="15%" duration={5}>
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-gold" />
              <span className="text-xs font-semibold text-ink">React 19 Compiler</span>
            </div>
          </FloatingElement>
        </section>

        {/* Section: Buttons & Icon Buttons */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Buttons & Icon Buttons</h2>
            <Badge variant="primary">useFormStatus Enabled</Badge>
          </div>

          <Card className="space-y-6">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Variants</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary Button</Button>
                <Button variant="secondary">Secondary Button</Button>
                <Button variant="outline">Outline Button</Button>
                <Button variant="ghost">Ghost Button</Button>
                <Button variant="danger">Danger Button</Button>
                <Button variant="premium">Premium Button</Button>
                <Button variant="primary" loading>Loading Button</Button>
                <Button variant="primary" disabled>Disabled</Button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Sizes & Icons</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm" icon={Send} iconPosition="left">Small</Button>
                <Button size="md" icon={Sparkles} iconPosition="left">Medium</Button>
                <Button size="lg" icon={ChevronRight} iconPosition="right">Large</Button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Icon Buttons</h3>
              <div className="flex flex-wrap items-center gap-3">
                <IconButton icon={Heart} variant="ghost" size="sm" aria-label="Like" onClick={() => toast.info('Liked!')} />
                <IconButton icon={Share2} variant="outline" size="md" aria-label="Share" onClick={() => toast.info('Share clicked')} />
                <IconButton icon={Edit} variant="secondary" size="md" aria-label="Edit" />
                <IconButton icon={Trash2} variant="danger" size="lg" aria-label="Delete" onClick={() => setIsAlertOpen(true)} />
              </div>
            </div>
          </Card>
        </section>

        {/* Section: Form Elements */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Form Controls & Inputs</h2>
            <span className="text-xs text-muted">Accessible useId & ref bindings</span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="space-y-4">
              <Input
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                icon={Search}
                placeholder="Enter username"
                required
              />

              <Input
                label="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={Mail}
                placeholder="elena@tonora.audio"
                error={email && !email.includes('@') ? 'Please provide a valid email address.' : undefined}
              />

              <PasswordInput
                label="Security Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={Lock}
                required
              />

              <Select
                label="Primary Tone Profile"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={[
                  { value: 'acoustic', label: 'Warm Acoustic & Chamber' },
                  { value: 'electronic', label: 'Crisp Ambient Electronic' },
                  { value: 'orchestral', label: 'Full Classical Symphonic' },
                  { value: 'lofi', label: 'Analog Vintage Lo-Fi' },
                ]}
              />
            </Card>

            <Card className="space-y-4">
              <Textarea
                label="Artist / Creator Biography"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about your creative craft..."
                required
              />

              <div className="space-y-3 pt-2">
                <Label>Preferences & Options</Label>
                <div className="flex flex-col gap-2.5">
                  <Checkbox
                    label="I accept the Tonora Terms of Service and Privacy Protocol"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />

                  <div className="flex items-center gap-4 pt-1">
                    <Radio
                      name="subscription"
                      value="standard"
                      label="Standard Tier"
                      checked={radioValue === 'standard'}
                      onChange={() => setRadioValue('standard')}
                    />
                    <Radio
                      name="subscription"
                      value="pro"
                      label="Master Pro Tier"
                      checked={radioValue === 'pro'}
                      onChange={() => setRadioValue('pro')}
                    />
                  </div>

                  <div className="pt-2">
                    <Toggle
                      label="Real-time master bus notifications"
                      checked={notifications}
                      onChange={(e) => setNotifications(e.target.checked)}
                    />
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Section: Navigation, Tabs & Segmented Control */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Navigation, Tabs & Controls</h2>
            <span className="text-xs text-muted">Keyboard Navigation Supported</span>
          </div>

          <Card className="space-y-6">
            <div className="space-y-2">
              <Label>Segmented Control (Controlled & Animated)</Label>
              <SegmentedControl
                options={['Daily', 'Weekly', 'Monthly', 'Quarterly']}
                value={selectedSegment}
                onChange={setSelectedSegment}
              />
            </div>

            <div className="space-y-2">
              <Label>Accessible Tabs (WAI-ARIA with Arrow Key Nav)</Label>
              <Tabs
                tabs={[
                  {
                    id: 'overview',
                    label: 'System Overview',
                    content: (
                      <div className="space-y-2 text-sm text-text">
                        <p>
                          Welcome to the Tonora system overview. All components are optimized for minimal
                          re-renders and maximum bundle efficiency.
                        </p>
                        <div className="flex gap-2 pt-2">
                          <Badge variant="success">Engine Nominal</Badge>
                          <Badge variant="secondary">Zero Stale Closures</Badge>
                        </div>
                      </div>
                    ),
                  },
                  {
                    id: 'analytics',
                    label: 'Acoustic Analytics',
                    content: (
                      <div className="space-y-3 text-sm text-text">
                        <p>Real-time telemetry and listener engagement metrics:</p>
                        <ProgressBar
                          value={progressVal}
                          ariaLabel="Streaming buffer percentage"
                        />
                        <div className="flex justify-between text-xs text-muted">
                          <span>Buffer: {progressVal}%</span>
                          <button
                            type="button"
                            className="font-medium text-gold hover:underline cursor-pointer"
                            onClick={() =>
                              setProgressVal((prev) => (prev >= 100 ? 20 : prev + 15))
                            }
                          >
                            Increment Buffer
                          </button>
                        </div>
                      </div>
                    ),
                  },
                  {
                    id: 'security',
                    label: 'Security & Auth',
                    content: (
                      <div className="space-y-2 text-sm text-text">
                        <p>
                          Authentication State: <strong>{auth.isAuthenticated ? 'Logged In' : 'Guest Mode'}</strong>
                        </p>
                        <p className="text-xs text-muted">
                          Token: {auth.token ? `${auth.token.slice(0, 16)}...` : 'None'}
                        </p>
                      </div>
                    ),
                  },
                ]}
              />
            </div>

            <div className="space-y-2">
              <Label>Filter Pills</Label>
              <div className="flex flex-wrap gap-2">
                {['Classical', 'Baroque', 'Romantic', 'Modernist', 'Minimalism'].map((genre) => (
                  <Pill
                    key={genre}
                    isActive={activePill === genre}
                    onClick={() => setActivePill(genre)}
                  >
                    {genre}
                  </Pill>
                ))}
              </div>
            </div>
          </Card>
        </section>

        {/* Section: Badges, Tags & Checklist Items */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Badges, Tags & Status</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="space-y-4">
              <h3 className="font-serif text-lg font-semibold text-ink">Badge Palette</h3>
              <div className="flex flex-wrap gap-2">
                <Badge variant="primary">Primary</Badge>
                <Badge variant="secondary">Gold Secondary</Badge>
                <Badge variant="success">Success</Badge>
                <Badge variant="warning">Warning</Badge>
                <Badge variant="error">Error</Badge>
                <Badge variant="neutral">Neutral</Badge>
                <Badge variant="secondary" pill>Pill Shape</Badge>
              </div>

              <div className="pt-2">
                <h4 className="mb-2 text-xs font-semibold uppercase text-muted">Tags</h4>
                <div className="flex flex-wrap gap-2">
                  <Tag>24-bit Flac</Tag>
                  <Tag>Dolby Atmos</Tag>
                  <Tag>Master Audio</Tag>
                </div>
              </div>
            </Card>

            <Card className="space-y-3">
              <h3 className="font-serif text-lg font-semibold text-ink">Onboarding Checklist</h3>
              <ChecklistItem label="Register artist account" status="done" />
              <ChecklistItem label="Upload high-res audio stems" status="done" />
              <ChecklistItem label="Configure spatial room acoustics" status="active" />
              <ChecklistItem label="Publish to global catalog" status="pending" isLast />
            </Card>

            <InfoCard title="Audio Fidelity Insight">
              <p className="text-sm text-text leading-relaxed">
                Tonora reproduces high-dynamic-range soundscapes. Every stem is calibrated to guarantee zero
                compression artifacts across audiophile output devices.
              </p>
            </InfoCard>
          </div>
        </section>

        {/* Section: Date & Calendar Components */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Calendar & DatePicker</h2>
            <span className="text-xs text-muted">Clean Event Handlers</span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="flex flex-col items-center justify-center">
              <div className="mb-3 text-sm font-medium text-muted">Interactive Month Calendar</div>
              <Calendar
                selected={calendarDate}
                onSelect={(d) => {
                  setCalendarDate(d);
                  toast.info(`Selected date: ${d.toDateString()}`);
                }}
              />
            </Card>

            <Card className="space-y-6">
              <div>
                <Label>Popover DatePicker</Label>
                <DatePicker
                  selected={selectedDate}
                  onChange={(d) => {
                    setSelectedDate(d);
                    toast.success('Broadcast schedule updated');
                  }}
                />
              </div>

              <div className="space-y-2 pt-2">
                <Label>Expandable Content</Label>
                <ExpandableText
                  text="Tonora was crafted for creators who refuse to compromise on sonic clarity. Behind every note lies meticulous algorithmic modeling, proprietary psychoacoustic filtering, and studio-grade mastering workflows designed from the ground up."
                  maxLines={2}
                />
              </div>

              <div className="space-y-2 pt-2">
                <Label>Interactive Tooltips</Label>
                <div className="flex flex-wrap gap-4">
                  <Tooltip content="Tooltip positioned on top" position="top">
                    <Button variant="outline" size="sm">Top Tooltip</Button>
                  </Tooltip>
                  <Tooltip content="Tooltip positioned on bottom" position="bottom">
                    <Button variant="outline" size="sm">Bottom Tooltip</Button>
                  </Tooltip>
                  <Tooltip content="Tooltip positioned on left" position="left">
                    <Button variant="outline" size="sm">Left</Button>
                  </Tooltip>
                  <Tooltip content="Tooltip positioned on right" position="right">
                    <Button variant="outline" size="sm">Right</Button>
                  </Tooltip>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Section: Accordion & Avatars */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Accordion & Avatars</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <Accordion
                allowMultiple
                defaultOpenIds={['faq-1']}
                items={[
                  {
                    id: 'faq-1',
                    title: 'What sets Tonora audio spatialization apart?',
                    content:
                      'Our engine models HRTF response curves in real time, delivering authentic room depth without phase cancellation.',
                  },
                  {
                    id: 'faq-2',
                    title: 'How does the React 19 architecture benefit performance?',
                    content:
                      'With React 19 Actions, transitions, and the React Compiler, unnecessary re-render passes are eliminated automatically.',
                  },
                  {
                    id: 'faq-3',
                    title: 'Are external event listeners cleaned up automatically?',
                    content:
                      'Yes! All scroll, resize, escape key, and mouse outside listeners are attached conditionally only while panels or popovers are open.',
                  },
                ]}
              />
            </div>

            <Card className="space-y-4">
              <h3 className="font-serif text-lg font-semibold text-ink">Avatar Displays</h3>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar size="sm" initials="ER" />
                <Avatar size="md" initials="TN" />
                <Avatar size="lg" initials="AU" />
                <Avatar size="xl" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80" alt="Elena" />
                <Avatar size="md" alt="Fallback User" />
              </div>
              <p className="text-xs text-muted">
                Graceful fallback to initials or icon on image load failure, with automatic error reset when prop changes.
              </p>
            </Card>
          </div>
        </section>

        {/* Section: Overlay Controllers & Modals */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Overlays & Dialogs</h2>
            <span className="text-xs text-muted">Framer Motion Exit Animations</span>
          </div>

          <Card className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              Launch Standard Modal
            </Button>
            <Button variant="secondary" onClick={() => setIsConfirmOpen(true)}>
              Launch Confirm Modal
            </Button>
            <Button variant="danger" onClick={() => setIsAlertOpen(true)}>
              Launch Alert Dialog
            </Button>
            <Button variant="outline" onClick={() => setIsDrawerOpen(true)}>
              Slide-Over Drawer
            </Button>
            <Button variant="ghost" onClick={() => setIsBottomSheetOpen(true)}>
              Bottom Sheet
            </Button>
          </Card>
        </section>

        {/* Section: React 19 Error Boundary Test */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="font-serif text-2xl font-bold text-ink">Error Boundary Resilience</h2>
            <Badge variant="warning">Crash Recovery</Badge>
          </div>

          <Card className="space-y-4">
            <p className="text-sm text-text">
              Test how the design system isolates runtime rendering exceptions without unmounting the rest of your application tree:
            </p>

            <div className="flex gap-3">
              <Button
                variant={crashWidget ? 'secondary' : 'danger'}
                onClick={() => {
                  startTransition(() => {
                    setCrashWidget((prev) => !prev);
                  });
                }}
              >
                {crashWidget ? 'Reset Simulated Crash' : 'Simulate Runtime Exception'}
              </Button>
            </div>

            <ErrorBoundary
              onReset={() => setCrashWidget(false)}
              fallback={({ error, reset }) => (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle size={16} /> Caught by ErrorBoundary
                  </div>
                  <p className="mt-1 text-xs text-red-700">{error.message}</p>
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-3 cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
                  >
                    Recover Component
                  </button>
                </div>
              )}
            >
              <BuggyWidget shouldCrash={crashWidget} />
            </ErrorBoundary>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-border bg-card py-8 text-center text-xs text-muted">
        <p>Tonora Audio Frontend Design System &bull; Built with React 19 & Tailwind CSS</p>
      </footer>

      {/* Modals & Overlays */}
      <ModalPanel
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Spatial Room Configuration"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setIsModalOpen(false);
                toast.success('Configuration saved successfully');
              }}
            >
              Save Parameters
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-text">
          <p>
            Configure simulated room dimensions, reflection damping, and convolution reverb targets.
          </p>
          <Input label="Room Reverberation Time (RT60)" defaultValue="1.4s" />
          <Toggle label="Enable early reflection clustering" defaultChecked />
        </div>
      </ModalPanel>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false);
          toast.success('Master broadcast initiated');
        }}
        title="Initiate Global Broadcast?"
        description="Are you sure you want to stream this master track live across all public subscriber nodes?"
        confirmText="Start Broadcast"
      />

      <AlertModalPanel
        isOpen={isAlertOpen}
        onClose={() => setIsAlertOpen(false)}
        onConfirm={() => {
          setIsAlertOpen(false);
          toast.error('Stem track deleted permanently');
        }}
        title="Delete Stem Track?"
        description="This action cannot be undone. All spatial calibration files associated with this stem will be permanently removed from disk."
        confirmText="Permanently Delete"
      />

      <DrawerPanel
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Mastering Inspector"
        width="md"
        footer={
          <Button variant="primary" onClick={() => setIsDrawerOpen(false)}>
            Close Inspector
          </Button>
        }
      >
        <div className="space-y-4 text-sm text-text">
          <p>Inspect real-time loudness (LUFS), true peak levels, and stereo correlation.</p>
          <div className="rounded-xl border border-border bg-card p-3 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted">Integrated LUFS</span>
              <strong className="text-ink">-14.2 LUFS</strong>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted">True Peak Max</span>
              <strong className="text-ink">-1.0 dBFS</strong>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted">Dynamic Range</span>
              <strong className="text-ink">11.4 LU</strong>
            </div>
          </div>
          <ProgressBar value={76} ariaLabel="Master level" />
        </div>
      </DrawerPanel>

      <BottomSheetPanel
        isOpen={isBottomSheetOpen}
        onClose={() => setIsBottomSheetOpen(false)}
      >
        <div className="space-y-4">
          <h3 className="font-serif text-xl font-bold text-ink">Playback Options</h3>
          <p className="text-sm text-text">
            Choose your desired sample rate and spatial output format:
          </p>
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => {
                setIsBottomSheetOpen(false);
                toast.info('Selected: 96kHz / 24-bit Lossless');
              }}
            >
              96kHz / 24-bit Lossless
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => {
                setIsBottomSheetOpen(false);
                toast.info('Selected: Binaural Spatial Audio');
              }}
            >
              Binaural Spatial Audio
            </Button>
          </div>
        </div>
      </BottomSheetPanel>
    </div>
  );
}
