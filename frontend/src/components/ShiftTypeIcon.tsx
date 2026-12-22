import {
  BeachAccess, Business, CalendarMonth, Cloud, Computer, DarkMode, DateRange, Event,
  FlightTakeoff, Handyman, HeadsetMic, Home, LocalHospital, PhoneInTalk, Public,
  Science, Star, Timer, WbSunny, WbTwilight,
} from '@mui/icons-material'

const icons = {
  event: Event,
  timer: Timer,
  home: Home,
  headset: HeadsetMic,
  beach: BeachAccess,
  sun: WbSunny,
  cloud: Cloud,
  computer: Computer,
  business: Business,
  public: Public,
  flight: FlightTakeoff,
  moon: DarkMode,
  science: Science,
  hospital: LocalHospital,
  twilight: WbTwilight,
  week: DateRange,
  phone: PhoneInTalk,
  leave: CalendarMonth,
  tools: Handyman,
  star: Star,
}

export const shiftIconChoices = Object.keys(icons) as Array<keyof typeof icons>

export function ShiftTypeIcon({ iconKey, typeId, color }: {
  iconKey?: string | null
  typeId?: number
  color?: string
}) {
  const automatic = shiftIconChoices[((typeId ?? 1) - 1) % shiftIconChoices.length] ?? 'event'
  const key = shiftIconChoices.find(choice => choice === iconKey) ?? automatic
  const Icon = icons[key]
  return <Icon fontSize="small" aria-hidden="true" data-shift-icon={key} sx={{ color, verticalAlign: 'middle', flexShrink: 0 }} />
}
