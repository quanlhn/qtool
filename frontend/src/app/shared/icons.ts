/** Inline 24px icons rendered with `[innerHTML]="icon | toolSymbol"`; currentColor so they follow text/hover color. */
const icon = (path: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;

export const ICONS = {
  copy: icon(
    "M9,18q-0.82,0-1.41-0.59T7,16V4Q7,3.17 7.59,2.59T9,2h9q0.82,0 1.41,0.59T20,4V16q0,0.82-0.59,1.41T18,18H9Zm0-2h9V4H9V16ZM5,22q-0.83,0-1.41-0.59T3,20V6H5V20H16v2H5Zm4-6V4V16Z",
  ),
  check: icon(
    "m9.55 18-5.7-5.7 1.43-1.42 4.27 4.27 9.17-9.17 1.43 1.42L9.55 18Z",
  ),
  download: icon(
    "M12 16 7 11l1.4-1.45 2.6 2.6V4h2v8.15l2.6-2.6L17 11l-5 5Zm-6 4q-.82 0-1.41-.59T4 18v-3h2v3h12v-3h2v3q0 .82-.59 1.41T18 20H6Z",
  ),
  edit: icon(
    "M5 19h1.43L16.2 9.23 14.78 7.8 5 17.58V19Zm-2 2v-4.25L16.2 3.58q.3-.28.66-.43t.76-.15q.4 0 .78.15t.65.45L20.43 5q.3.28.44.65t.14.75q0 .4-.14.76t-.44.66L7.25 21H3Z",
  ),
  delete: icon(
    "M7 21q-.82 0-1.41-.59T5 19V6H4V4h5V3h6v1h5v2h-1v13q0 .82-.59 1.41T17 21H7ZM17 6H7v13h10V6ZM9 17h2V8H9v9Zm4 0h2V8h-2v9Z",
  ),
  close: icon(
    "m6.4 19-1.4-1.4 5.6-5.6L5 6.4 6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19Z",
  ),
  menu: icon("M3 18v-2h18v2H3Zm0-5v-2h18v2H3Zm0-5V6h18v2H3Z"),
  lock: icon(
    "M6 22q-.82 0-1.41-.59T4 20V10q0-.82.59-1.41T6 8h1V6q0-2.07 1.46-3.54T12 1t3.54 1.46T17 6v2h1q.82 0 1.41.59T20 10v10q0 .82-.59 1.41T18 22H6Zm0-2h12V10H6v10Zm6-3q.82 0 1.41-.59T14 15t-.59-1.41T12 13t-1.41.59T10 15t.59 1.41T12 17ZM9 8h6V6q0-1.25-.88-2.12T12 3t-2.12.88T9 6v2Z",
  ),
  bell: icon(
    "M4 19v-2h2v-7q0-2.07 1.25-3.69T10.5 4.2v-.7q0-.62.44-1.06T12 2t1.06.44.44 1.06v.7q2 .5 3.25 2.11T18 10v7h2v2H4Zm8 3q-.82 0-1.41-.59T10 20h4q0 .82-.59 1.41T12 22Zm-4-5h8v-7q0-1.65-1.17-2.82T12 6 9.18 7.18 8 10v7Z",
  ),
  pin: icon(
    "m16 12 2 2v2h-5v6l-1 1-1-1v-6H6v-2l2-2V5H7V3h10v2h-1v7Zm-7.15 2h6.3L14 12.85V5h-4v7.85L8.85 14Z",
  ),
  pinned: icon("m16 12 2 2v2h-5v6l-1 1-1-1v-6H6v-2l2-2V5H7V3h10v2h-1v7Z"),
  search: icon(
    "m19.6 21-6.3-6.3q-.75.6-1.72.95T9.5 16q-2.72 0-4.61-1.89T3 9.5t1.89-4.61T9.5 3t4.61 1.89T16 9.5q0 1.1-.35 2.08t-.95 1.72l6.3 6.3L19.6 21ZM9.5 14q1.88 0 3.19-1.31T14 9.5t-1.31-3.19T9.5 5 6.31 6.31 5 9.5t1.31 3.19T9.5 14Z",
  ),
  arrow: icon("M16.17 13H4v-2h12.17l-5.6-5.6L12 4l8 8-8 8-1.43-1.4 5.6-5.6Z"),
} as const;
