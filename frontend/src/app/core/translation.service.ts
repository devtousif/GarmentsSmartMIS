import { Injectable, signal } from '@angular/core';

/** key: [English, Bangla] */
const WORDS = {
  appName: ['Garments Smart MIS', 'গার্মেন্টস স্মার্ট এমআইএস'],
  signIn: ['Sign in', 'সাইন ইন'],
  signOut: ['Sign out', 'সাইন আউট'],
  loginId: ['Employee ID or Email', 'কর্মী আইডি বা ইমেইল'],
  password: ['Password', 'পাসওয়ার্ড'],
  demo: ['One-click demo login', 'এক ক্লিকে ডেমো লগইন'],
  dashboard: ['Dashboard', 'ড্যাশবোর্ড'],
  devices: ['Devices', 'ডিভাইস'],
  network: ['Network', 'নেটওয়ার্ক'],
  team: ['Team Board', 'টিম বোর্ড'],
  live: ['Live', 'লাইভ'],
  offline: ['Offline', 'অফলাইন'],
  allBlocks: ['All Blocks', 'সব ব্লক'],
  produced: ['Produced', 'উৎপাদন'],
  target: ['Target', 'লক্ষ্য'],
  wip: ['WIP', 'চলমান কাজ'],
  defects: ['Defects', 'ত্রুটি'],
  efficiency: ['Efficiency', 'দক্ষতা'],
  lines: ['Lines', 'লাইন'],
  line: ['Line', 'লাইন'],
  hour: ['Hour', 'ঘণ্টা'],
  logOutput: ['+ Log Output', '+ আউটপুট দিন'],
  workFlow: ['Work-center pipeline', 'ওয়ার্ক সেন্টার প্রবাহ'],
  deviceStatus: ['Device status', 'ডিভাইসের অবস্থা'],
  routerAlerts: ['Wi-Fi 6 load alerts', 'ওয়াই-ফাই ৬ লোড সতর্কতা'],
  noAlerts: ['No overloaded routers.', 'কোনো অতিরিক্ত লোডের রাউটার নেই।'],
  active: ['Active', 'সক্রিয়'],
  reserve: ['Reserve', 'রিজার্ভ'],
  productionDate: ['Production date', 'উৎপাদনের তারিখ'],
  openTasks: ['Open tasks', 'খোলা কাজ'],
  blocked: ['Blocked', 'আটকে আছে'],
  save: ['Save', 'সংরক্ষণ'],
  cancel: ['Cancel', 'বাতিল'],
  close: ['Close', 'বন্ধ'],
  search: ['Search', 'খুঁজুন'],
  searchDevices: ['Asset tag or Employee ID', 'অ্যাসেট ট্যাগ বা কর্মী আইডি'],
  allTypes: ['All types', 'সব ধরন'],
  allStatuses: ['All statuses', 'সব অবস্থা'],
  asset: ['Asset', 'অ্যাসেট'],
  type: ['Type', 'ধরন'],
  location: ['Location', 'অবস্থান'],
  assignee: ['Assigned to', 'দায়িত্বপ্রাপ্ত'],
  status: ['Status', 'অবস্থা'],
  checklist: ['TV checklist', 'টিভি চেকলিস্ট'],
  assign: ['Assign', 'বরাদ্দ'],
  unassign: ['Unassign', 'বরাদ্দ বাতিল'],
  previous: ['Previous', 'আগের'],
  next: ['Next', 'পরের'],
  bandwidth: ['Bandwidth', 'ব্যান্ডউইথ'],
  clients: ['Connected devices', 'সংযুক্ত ডিভাইস'],
  stability: ['Stability', 'স্থিতিশীলতা'],
  channel: ['Channel', 'চ্যানেল'],
  rebalance: ['Rebalance Load', 'লোড ভারসাম্য করুন'],
  newAgenda: ['+ New Agenda', '+ নতুন এজেন্ডা'],
  editAgenda: ['Edit Agenda', 'এজেন্ডা সম্পাদনা'],
  board: ['Board', 'বোর্ড'],
  table: ['Table', 'টেবিল'],
  allTeams: ['All teams', 'সব টিম'],
  title: ['Title', 'শিরোনাম'],
  description: ['Description', 'বিবরণ'],
  priority: ['Priority', 'অগ্রাধিকার'],
  teamName: ['Team', 'টিম'],
  block: ['Block', 'ব্লক'],
  dueDate: ['Due date', 'শেষ তারিখ'],
  blockerNote: ['Blocker note', 'বাধার কারণ'],
  edit: ['Edit', 'সম্পাদনা'],
  remove: ['Delete', 'মুছুন']
} satisfies Record<string, [string, string]>;

export type Word = keyof typeof WORDS;

@Injectable({ providedIn: 'root' })
export class TranslationService {
  readonly lang = signal<'en' | 'bn'>(savedLang());

  t(key: Word): string { return WORDS[key][this.lang() === 'en' ? 0 : 1]; }

  toggle() {
    this.lang.update(l => (l === 'en' ? 'bn' : 'en'));
    try { localStorage.setItem('smartmis.lang', this.lang()); } catch { /* private mode */ }
  }
}

function savedLang(): 'en' | 'bn' {
  try { return localStorage.getItem('smartmis.lang') === 'bn' ? 'bn' : 'en'; } catch { return 'en'; }
}
