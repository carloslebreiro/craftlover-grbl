import { defineConfig } from 'vitepress';

const REPO = 'https://github.com/craft-lover-lab/craftlover-grbl';
const KOFI = 'https://ko-fi.com/caftloverlab';

export default defineConfig({
  title: 'CraftLover GRBL',
  description: 'Free, open-source laser software for GRBL diode lasers: design, frame and engrave from one window.',
  cleanUrls: true,
  lastUpdated: true,
  appearance: 'dark',
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/icon.png' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap' }],
    ['meta', { property: 'og:image', content: '/img/designer.webp' }],
  ],
  themeConfig: {
    logo: '/icon.png',
    socialLinks: [{ icon: 'github', link: REPO }],
    search: { provider: 'local' },
  },
  locales: {
    root: {
      label: 'English',
      lang: 'en',
      themeConfig: {
        nav: [
          { text: 'Guide', link: '/guide/' },
          { text: 'Machines', link: '/guide/machines' },
          { text: 'Download', link: `${REPO}/releases/latest/download/CraftLover-GRBL-Setup.exe` },
          { text: 'Support ☕', link: KOFI },
        ],
        sidebar: {
          '/guide/': [
            {
              text: 'Getting started',
              items: [
                { text: 'Install', link: '/guide/' },
                { text: 'Supported machines', link: '/guide/machines' },
              ],
            },
          ],
        },
        editLink: { pattern: `${REPO}/edit/master/website/:path`, text: 'Improve this page' },
        footer: { message: 'Free and open source under the MIT license.', copyright: '© CraftLover Lab' },
      },
    },
    vi: {
      label: 'Tiếng Việt',
      lang: 'vi',
      link: '/vi/',
      themeConfig: {
        nav: [
          { text: 'Hướng dẫn', link: '/vi/guide/' },
          { text: 'Máy hỗ trợ', link: '/vi/guide/machines' },
          { text: 'Tải về', link: `${REPO}/releases/latest/download/CraftLover-GRBL-Setup.exe` },
          { text: 'Ủng hộ ☕', link: KOFI },
        ],
        sidebar: {
          '/vi/guide/': [
            {
              text: 'Bắt đầu',
              items: [
                { text: 'Cài đặt', link: '/vi/guide/' },
                { text: 'Máy được hỗ trợ', link: '/vi/guide/machines' },
              ],
            },
          ],
        },
        editLink: { pattern: `${REPO}/edit/master/website/:path`, text: 'Sửa trang này' },
        footer: { message: 'Miễn phí và mã nguồn mở theo giấy phép MIT.', copyright: '© CraftLover Lab' },
        outline: { label: 'Trên trang này' },
        docFooter: { prev: 'Trang trước', next: 'Trang sau' },
        lastUpdated: { text: 'Cập nhật' },
        darkModeSwitchLabel: 'Giao diện',
        sidebarMenuLabel: 'Menu',
        returnToTopLabel: 'Lên đầu trang',
      },
    },
  },
});
