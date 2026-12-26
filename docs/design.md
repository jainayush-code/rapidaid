# Interface design

Five people use RapidAid, in five different situations. They should not get the same screen.

## What was wrong with the first version

- Every role had the same narrow column of white boxes, so nothing told a driver from a clerk.
- The control room gave the map about a third of the screen, and hid the queue below two banners.
- Every button had the same weight. "Replace this unit" was the loudest thing a dispatcher saw.
- A caller chose from closed lists, which takes two taps and reading while frightened.
- A driver read the time left as a small number, and had no map.
- P2, P3 and P4 looked alike.

## One screen per situation

| Role | Where they are | What the screen does |
|---|---|---|
| Caller | Frightened, on a phone, one hand | Large tiles, one tap per answer, SOS always in reach. Afterwards: one big arrival time and one line of progress |
| Driver | Moving, phone on the dashboard | Dark by default, very large type, a ring that empties, a map, and actions under the thumb |
| Dispatcher | Hours at a wide screen in a dim room | Dark, the map fills the middle, the queue on the left, one case on the right, no page scrolling |
| Hospital staff | Standing at a tablet in a bright ward | A light board: who is coming, how serious, which bed; beds change with plus and minus |
| Admin | At a desk, looking things up | A side menu, tables with a filter, and the form beside the table |

Every role can switch between day and night colours. The choice is remembered on that device.

## Colour

The colours come from ambulance livery: green and yellow squares that can be seen from far away.

| Colour | Meaning |
|---|---|
| Green | RapidAid itself, the main action, a free unit |
| Yellow | The thing chosen now, and the main action on dark screens |
| Red | Only P1, the SOS button, and failures |
| Orange | P2 and warnings |
| Blue | A unit on a trip |

Colour is never the only sign: each one comes with a word, a number or a shape. Text has a contrast
of at least 4.5 to 1 in both themes, and the browser tests check every role's screen for it.

## Type

- **Barlow Semi Condensed** for headings, numbers and unit names. It is based on road signs and
  number plates, and stays readable at a glance.
- **Atkinson Hyperlegible Next** for everything else. It was made for people with low vision, so
  letters that look alike are drawn apart.
- Three weights: 400 to read, 600 for labels, 700 for headings and numbers. Digits have equal
  widths, so a running clock does not shake.
- Both are served by RapidAid itself. No visitor's address goes to a font company.

## Pictures and movement

Drawings are vector shapes in the code, so they are sharp, small and follow the theme. Movement has
to say something:

| Movement | What it says |
|---|---|
| Ring around a P1 case | This one first |
| Ambulance moving along the progress line | How far help has come |
| Ring that empties | Time left to answer |
| Dot that breathes | The data is live |
| Panel that slides in once | This is new |

People who ask their device for less movement get none of it.
