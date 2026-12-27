import HomeOutlined from '@mui/icons-material/HomeOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import EventNoteOutlined from '@mui/icons-material/EventNoteOutlined';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import HourglassEmptyOutlined from '@mui/icons-material/HourglassEmptyOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined';
import RuleOutlined from '@mui/icons-material/RuleOutlined';
import BarChartOutlined from '@mui/icons-material/BarChartOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';

export const userNavigation = [
  { label: 'navigation.dashboard', path: '/', icon: HomeOutlined },
  { label: 'navigation.resources', path: '/resources', icon: SearchOutlined },
  { label: 'navigation.reservations', path: '/reservations', icon: EventNoteOutlined },
  { label: 'navigation.calendar', path: '/calendar', icon: CalendarMonthOutlined },
  { label: 'navigation.waitlist', path: '/waitlist', icon: HourglassEmptyOutlined },
];

export const adminNavigation = [
  { label: 'navigation.adminResources', path: '/admin/resources', icon: Inventory2Outlined },
  { label: 'navigation.resourceTypes', path: '/admin/resource-types', icon: CategoryOutlined },
  { label: 'navigation.users', path: '/admin/users', icon: PeopleOutlined },
  { label: 'navigation.approvals', path: '/admin/approvals', icon: FactCheckOutlined },
  { label: 'navigation.policies', path: '/admin/policies', icon: RuleOutlined },
  { label: 'navigation.statistics', path: '/admin/statistics', icon: BarChartOutlined },
  { label: 'navigation.logs', path: '/admin/logs', icon: HistoryOutlined },
];