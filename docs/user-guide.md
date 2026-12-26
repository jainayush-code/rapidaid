# RapidAid: the complete guide

What RapidAid is, what it can do, and how each person uses it, step by step. You need no technical
knowledge for parts 1 to 9. Part 10 onwards explains how it works inside.

> RapidAid is a simulation with invented data. In a real emergency, phone your local emergency number.

1. [What RapidAid is for](#1-what-rapidaid-is-for)
2. [Words used in this guide](#2-words-used-in-this-guide)
3. [Open RapidAid](#3-open-rapidaid)
4. [One complete trip, from SOS to hospital](#4-one-complete-trip-from-sos-to-hospital)
5. [The caller](#5-the-caller)
6. [The driver](#6-the-driver)
7. [The dispatcher](#7-the-dispatcher)
8. [Hospital staff](#8-hospital-staff)
9. [The administrator](#9-the-administrator)
10. [How RapidAid decides](#10-how-rapidaid-decides)
11. [When things go wrong](#11-when-things-go-wrong)
12. [Try the special situations yourself](#12-try-the-special-situations-yourself)
13. [What runs behind the screens](#13-what-runs-behind-the-screens)
14. [Privacy and safety](#14-privacy-and-safety)
15. [Every rule and number in one place](#15-every-rule-and-number-in-one-place)
16. [What RapidAid cannot do](#16-what-rapidaid-cannot-do)
17. [Questions and problems](#17-questions-and-problems)

---

## 1. What RapidAid is for

**The problem.** After an accident, many people need help at once and there are too few ambulances.
Somebody has to decide, within seconds, which ambulance goes to which patient, and which hospital
has a bed. Sending the nearest ambulance sounds right, but it can be wrong:

- The nearest one may have only basic equipment, while the patient is not breathing.
- It may be the last one in its area, which then has nobody.
- It may drive to a hospital with no free bed.
- Two people may send the same ambulance to two patients.

**What RapidAid does.** It connects everyone involved and makes that choice in a moment:

1. A **caller** asks for help with a few taps.
2. RapidAid works out how serious it is, then books **an ambulance and a hospital bed together**.
3. A **driver** accepts and drives there.
4. The **hospital** sees who is coming and which bed is needed.
5. A **dispatcher** watches the whole city, sees the reason for every choice, and can change it.
6. An **administrator** adds hospitals, ambulances and staff.

Everybody sees the same trip, each on a screen made for their situation.

## 2. Words used in this guide

| Word | Meaning |
|---|---|
| **SOS** | A request for help from a caller |
| **Case** or **incident** | One request, from the SOS until it is finished. Each has a number, such as #72 |
| **Unit** | An ambulance with its driver. Each has a name, such as A-03 |
| **Basic / advanced unit** | Advanced units carry more equipment, for patients in danger of dying |
| **Offer** | "Can you take this case?", sent to one driver |
| **Severity** | How serious a case is, from P1 to P4 (see below) |
| **Bed held** | A bed kept free for one patient, so nobody else can get it |
| **Surge mode** | A way of working for when many cases wait at once |

| Severity | Meaning | Colour |
|---|---|---|
| **P1** | Life in danger | Red |
| **P2** | Serious | Orange |
| **P3** | Can wait a little | No colour |
| **P4** | Planned, such as moving a patient between hospitals | No colour |

## 3. Open RapidAid

![The sign-in page with an ambulance in a city at night, four buttons to try the demo, and the sign-in form](images/guide/sign-in.png)

### The quick way: the live demo

Open **https://43-204-76-214.sslip.io** and press one of the four buttons under **Try the demo**. You
need no account and no password.

| Button | You become |
|---|---|
| **See the control room** | The dispatcher |
| **Ask for an ambulance** | A caller |
| **Drive an ambulance** | The driver of unit A-20 |
| **Receive patients** | Staff at City General hospital |

The city is alive: 14 ambulances drive by themselves, and invented patients call for help.

All visitors share these accounts. If you open **Ask for an ambulance** and find a request already
running, another visitor sent it. Press **Create a caller account** to have one of your own; any
invented email address works. Please type nothing private.

### On your own computer

You need Docker Desktop. In the project folder:

```
docker compose up --build
```

Then open **http://localhost:5173** and sign in with one of these. The password for all of them is
`local-only-password`.

| Sign in as | Role |
|---|---|
| `caller@example.com` | Caller |
| `driver1@example.com` to `driver20@example.com` | Drivers of units A-01 to A-20. Units 3, 6, 9, 12, 15 and 18 are advanced |
| `dispatcher@example.com` | Dispatcher |
| `hospital@example.com` | Staff at City General |
| `hospital2@…`, `hospital3@…`, `hospital4@…` | Staff at Northside, Lakeview and West End |
| `admin@example.com` | Administrator |

Here nothing moves by itself: every driver is offline until somebody signs in and goes online. For a
city that moves on its own, as in the live demo, start it with:

```
docker compose --profile demo up --build
```

### Being several people at once

A browser remembers one sign-in. To see the caller and the driver side by side, each person needs a
separate browser. For example: a normal Chrome window, a Chrome **private** window, an Edge window
and an Edge private window. Two tabs of one browser are the same person.

### On every screen

- The **sun or moon** button switches between day and night colours. Your choice is remembered on
  this device. Dispatchers and drivers start with night colours, everyone else with day colours.
- **Sign out** ends your session. Otherwise you stay signed in for 7 days after your last visit.

## 4. One complete trip, from SOS to hospital

This takes about three minutes and shows the whole system. Do it on your own computer, started with
`docker compose up --build`, so that no other ambulance takes your case.

**Prepare.** Open four separate browsers (see above) and sign in as `dispatcher`, `hospital`,
`driver3` and `caller`.

| Step | Who | Do this | What happens |
|---|---|---|---|
| 1 | Driver | Press **Go online** | "You are online" and "Live position is on." The control room shows **Free units 1** and a green dot on the map |
| 2 | Hospital | Look at **Free beds**, ICU | It says 4 |
| 3 | Caller | Choose **Central Station**, **Sudden illness**, awake **No**, breathing **Yes**, bleeding **No**. Type a note, such as "Blue gate, second floor" | The text above the red button changes from "5 answers left" to "Ready to send" |
| 4 | Caller | Press **Send SOS** | "Finding an ambulance". For 5 seconds you can press **Undo** |
| 5 | Driver | Wait a moment | The offer appears: a ring counts down from 30 seconds, with **P1**, the kind of case, the distance in minutes and the hospital |
| 6 | Driver | Press **Accept** | "Drive to the patient", with a map and the distance left |
| 7 | Caller | Look | "An ambulance is on the way", with the minutes until it arrives and the ambulance on a map |
| 8 | Hospital | Look | The patient is under **Patients on the way** with "ICU bed held". Free ICU beds went from 4 to 3 |
| 9 | Dispatcher | Look at the right side | The case, its unit and hospital, and the reason: "Advanced unit, close enough for a P1" |
| 10 | Driver | Press **Read medical note** | The caller's note |
| 11 | Driver | Press **I have arrived** | The caller sees "The ambulance has arrived" |
| 12 | Driver | Press **Leave for hospital** | The caller sees "On the way to hospital" and can no longer cancel |
| 13 | Driver | Press **Patient handed over** | The caller sees "Arrived at hospital". The driver is free for the next case |
| 14 | Dispatcher | Open **Reports** | The trip is under **Recently finished**, and its times are in the table |

The whole life of a case looks like this:

```mermaid
stateDiagram-v2
    state "Finding a unit" as requested
    state "Offer sent to a driver" as offered
    state "Unit on the way" as accepted
    state "Unit with the patient" as pickup
    state "Going to hospital" as hospital
    [*] --> requested: SOS sent
    requested --> offered: unit and bed booked
    offered --> requested: driver says no, or does not answer
    offered --> accepted: driver accepts
    accepted --> pickup: I have arrived
    pickup --> hospital: Leave for hospital
    hospital --> Completed: Patient handed over
    accepted --> requested: breakdown, replaced, or called to a P1
    pickup --> requested: breakdown or replaced
    hospital --> requested: breakdown or replaced
    requested --> Cancelled
    offered --> Cancelled
    accepted --> Cancelled
    pickup --> Cancelled
```

Any other move is refused, so a wrong tap can never skip a step or bring a finished case back.

---

## 5. The caller

**Who:** someone who needs an ambulance. **Where:** on a phone, frightened, with one free hand. So the
screen has large tiles, one question after another, and the SOS button is always in reach.

![Five phone screens: the empty form, the form filled in, finding an ambulance, an ambulance 2 minutes away, and arrived at hospital](images/guide/caller.png)

### Ask for help

1. **Where are you?** Choose one of four places in the demo city.
2. **What happened?** Road accident, chest pain, injury, sudden illness or planned transfer.
3. **Three questions:** Is the person awake? Are they breathing normally? Is there heavy bleeding?
   If you do not know, choose **Not sure**. RapidAid then assumes the worse answer, because sending
   help too fast costs less than sending it too slowly.
4. **Anything the crew should know?** This is optional. Write what you see, in English or Hindi. If it
   contains a danger sign, such as "he is not responding", the case becomes more serious.
5. Press **Send SOS**.

If the connection is weak, the app sends the same request again by itself, up to four times. It can
never create two cases from one press.

If it cannot be sent, the app says so in red: **"Your request was not sent"**, and tells you to phone
the emergency number. It never lets you wait for help that is not coming.

### While you wait

| You see | It means |
|---|---|
| **Finding an ambulance** | Your request is saved. Keep the screen open |
| **An ambulance is on the way** | A driver accepted. The large number is the time until it reaches you |
| **The ambulance has arrived** | The crew is with you |
| **On the way to hospital** | The hospital knows, and a bed is held |
| **Arrived at hospital** | Finished. Press **Close** to return to the start |
| **Sending another ambulance** | The first one had a problem, or was called to someone in mortal danger nearby. You keep your place and your bed |
| **Someone has already reported this** | A dispatcher found an earlier call about the same emergency. If yours is a different one, press **Mine is a different emergency** and your request opens again |
| **No signal from the ambulance** | Its position is old, so RapidAid shows no arrival time instead of a wrong one |

**While you wait** also lists practical things to do, such as opening the gate. **Updates** lists every
message about your trips.

### Change your mind

- In the first 5 seconds: press **Undo**.
- Later: press **Cancel request**, then **Yes, cancel**.
- Once the ambulance leaves for the hospital, you can no longer cancel.

You can close the page or lose the connection. When you return, your request is still there.

## 6. The driver

**Who:** the driver of one ambulance. **Where:** the phone is on the dashboard. So the screen is dark,
the letters are very large, and the important button is always at the bottom, under the thumb.

![Five phone screens: offline, online, a new call with a countdown of 25 seconds, driving to the patient, and with the patient](images/guide/driver.png)

### Start and end a shift

- **Go online** to receive calls. Keep the page open: it reports your position every 2 seconds.
- **Go offline** to stop. This is not possible during a trip.

If the page is closed without going offline, RapidAid stops offering you cases after 30 seconds and
marks you offline after 5 minutes.

### Answer an offer

A ring counts down from **30 seconds**. You see the severity, what happened, how far away the patient
is, and the hospital. The phone vibrates if it can.

| You | What happens |
|---|---|
| Press **Accept** | The trip is yours, and the caller is told |
| Press **Reject** | The next best unit is asked at once. You stay online |
| Do nothing | The offer goes to someone else and **you go offline**, so that a driver who has walked away does not hold up the next patient |

### Drive the trip

| Screen | Press |
|---|---|
| **Drive to the patient** | **I have arrived** |
| **With the patient** | **Leave for hospital** |
| **Drive to hospital** | **Patient handed over** |

On the way you can also use:

- **Open navigation**: directions in OpenStreetMap.
- **Read medical note**: what the caller wrote. Each reading is recorded.
- **Stop** and **Drive on**: only for this demo. Your unit drives by itself, in a straight line and
  much faster than a real one.

### Special messages

- **"Change of plan: this patient is in mortal danger and you are close."** You were on the way to a
  minor case and are needed for a P1. Accept or reject it like any offer. Another unit is found for
  your last patient.
- **"The patient is inside another ambulance that has stopped."** Go to that ambulance, not to the
  first address.
- **"That call is no longer yours."** It ran out of time, was cancelled, or went to another unit.

### If your ambulance breaks down

Press **Report a breakdown**, then **I cannot go on**. Another ambulance takes over and you go offline.
If the patient is already with you, the new one is sent to where you stopped. Go online again when the
ambulance is repaired.

## 7. The dispatcher

**Who:** the person responsible for the whole city. **Where:** at a wide screen, for hours. So the
screen is dark, fills the window and never needs scrolling. RapidAid makes the choices; the dispatcher
watches, understands and corrects.

![The control room: numbers and the incident queue on the left, the map in the middle, and one case with its details on the right](images/control-room.png)

### Live city

**On the left**

- **Waiting, On a trip, Free units:** the state of the city now.
- **Live:** the picture is refreshed every second. If the connection is lost, it says how old the
  picture is and reconnects by itself.
- **Surge mode:** see below.
- **Incident queue:** all open cases, the most serious first. Each shows its severity, number, kind and
  state, and either how long it has waited or how soon the unit arrives. Click one to select it.

**In the middle: the map**

| Sign | Meaning |
|---|---|
| Green dot | A free unit. Click it for its name |
| Blue label | A unit on a trip |
| Grey | A unit with no signal for 30 seconds |
| Red label with a pulsing ring | A P1 case |
| Orange label | A P2 case |
| White label with H | A hospital |
| Dashed line | The direction of the selected trip, not the road |

**On the right: the selected case**

- How far the trip has come, the unit, the arrival time and the hospital.
- Why the severity was raised, if it was, for example "Raised by words in the note: heavy bleeding".
- **Read medical note.** Each reading is recorded.
- **What happened:** every unit that was asked, what it answered, and **the reasons for the choice**.
  Open **Units compared** to see each other unit and why it was passed over, such as "Kept free for
  serious cases".

### What a dispatcher can change

| Button | Use it when | What happens |
|---|---|---|
| **Replace this unit** | The unit cannot get there | You give a reason. The unit is taken off, its driver is told, and the next best unit is asked. The patient keeps the bed |
| **Change severity** | You know more than the system | You may raise or lower it, with a reason. A language model cannot overrule you afterwards |
| **Cancel incident** | Nobody needs help any more. Not possible once the unit has left for the hospital | The unit and the bed become free |
| **Turn on surge mode** | Many cases wait at once | All waiting cases are matched together. RapidAid suggests it when more cases wait than units are free |

### Alerts

Cases that need a person appear in a red box on the map:

| Alert | When |
|---|---|
| P1 case: no driver has accepted yet | After 1 minute |
| No unit found | After 2 minutes. Drivers who said no are now asked again |
| The unit has stopped reporting its position | After 1 minute of silence during a trip |
| The unit broke down | At once |

Press **Open** to see the case, and **I am on it** so that other dispatchers know. An alert closes by
itself when its cause is gone.

### Possible duplicates

One accident brings several calls. If two reports are close in place, time and words, the newer one
says **"Maybe the same as #12"**. RapidAid never closes a case by itself. You decide:

- **Look at #12** to compare them.
- **No, different patients** keeps both.
- **Yes, close** closes the newer one and frees its ambulance. If it was the more serious of the two,
  the other takes over its severity.

If you are not sure, keep both. The caller can also open their case again.

### Reports

![The reports page: response times by severity, answered offers, and one finished trip with its history](images/guide/reports.png)

- **Response times** for 24 hours, 7 days or 30 days: how long until the first offer, until a driver
  accepted, and until the patient was reached. The large number is the middle one: half were faster.
- **Offers** accepted, rejected and not answered.
- **Recently finished** cases, each with its full history.

### Compare strategies

![The comparison page: a chart and a table with two strategies on the same invented day](images/strategies.png)

"Is this really better than sending the nearest ambulance?" This page answers that. It plays one
invented day from midnight to midnight, once per strategy, with exactly the same patients. It does not
touch the live city.

1. Choose an **ordinary day** or a **major accident at 6 pm**.
2. Choose two strategies.
3. Press **Play another day** to try a different one.

| Strategy | What it does |
|---|---|
| Nearest first | Always the fastest unit. The simple way, to compare with |
| Priority aware | Also looks at severity, equipment and coverage |
| Batch matching | Matches all waiting cases together, as in surge mode |
| With diversion | Priority aware, and may call a unit back for a P1. **This is how RapidAid normally works** |

One day can be luck, so the table below it shows the average of 50 days.

## 8. Hospital staff

**Who:** staff of one hospital. **Where:** standing at a tablet in a bright ward. So the screen is
light, like a board on the wall. They only see their own hospital.

![The hospital board: one P1 patient on the way with an ICU bed held, and the free beds with plus and minus buttons](images/guide/hospital.png)

- **Patients on the way:** severity, what happened, which bed is held, and how far the trip has come.
  P1 patients have a red frame. **Read medical note** helps to prepare.
- **Free beds:** general, trauma and ICU. Change a number with **−** and **+**, or type it, then press
  **Save**.
- **Updates:** a patient is coming, has left the scene, was handed over, or is no longer coming.

**Keep the numbers right.** RapidAid only sends patients where a suitable bed is free.

Beds held for patients on the way are already subtracted. Example: 4 ICU beds are free and one patient
is coming, so the screen says 3. Do not subtract that patient again.

If a patient is no longer coming, the bed becomes free by itself.

## 9. The administrator

**Who:** the person who sets up the system. **Where:** at a desk.

![The admin page: a menu on the left, the list of ambulances, and the form to add one](images/guide/admin.png)

| Section | Use it to |
|---|---|
| **Users** | See accounts, and add drivers, dispatchers, hospital staff or administrators |
| **Hospitals** | Add a hospital with its place and specialties. RapidAid uses `cardiac` and `trauma` |
| **Ambulances** | Add a unit, basic or advanced, and give it a driver |
| **Audit log** | See the latest 50 important actions: who did what, and when. Nobody can edit or delete them |
| **Response times** | The same report as the dispatcher's |
| **Strategies** | The same comparison as the dispatcher's |

**Filter this list** finds an entry quickly. **System status** shows whether the main parts are running.

### Add a new hospital and ambulance

The order matters, because each step needs the one before:

1. **Hospitals**: add the name, latitude, longitude and specialties.
2. **Users**: add a person with the role **Hospital staff** and choose the new hospital.
3. That person signs in and saves the **free beds**. Until then the hospital gets no patients.
4. **Users**: add a person with the role **Driver**. Passwords have at least 12 characters.
5. **Ambulances**: add the registration and equipment, and choose that driver.
6. The driver signs in and presses **Go online**.

The live demo has no administrator button on purpose: visitors must not change the city.

---

## 10. How RapidAid decides

### Step 1: how serious is it?

From the caller's answers. The first line that fits counts:

| If | Then |
|---|---|
| Not awake, or not breathing normally, or not sure of either | **P1** |
| Heavy bleeding, or not sure, or a road accident, or chest pain | **P2** |
| A planned transfer | **P4** |
| Anything else | **P3** |

**A second opinion.** RapidAid also reads the note for danger signs in English, in Hindi, and in Hindi
written with Latin letters. Example: the caller answers that the person is awake, but writes "he is not
responding". The case becomes P1. A second opinion can only make a case more serious, never less.

A list of words does this. A language model can be added for notes that describe danger indirectly:
in a test with 20 such calls the list missed 19, and the model 4. It is off in the live demo. Only a dispatcher can lower a severity.

### Step 2: who is served first?

The most serious case, then whoever has waited longest. So that nobody waits for ever, a P3 or P4 rises
one level for every 10 minutes it waits, but never above P2. A P1 always comes first.

### Step 3: which ambulance?

Only units that are online, free and seen in the last 30 seconds.

**For a P1:** the fastest **advanced** unit that can arrive within 15 minutes. If there is none, the
fastest unit of any kind.

**For the others:** the fastest unit, with two corrections:

- For a P3 or P4, an advanced unit counts as **5 minutes slower**, to keep it free for serious cases.
- A unit that is the last free one within 3 km counts as **1 minute slower**, to keep its area covered.

*Example.* A P3 patient. Unit A-03 is advanced and 4 minutes away. Unit A-07 is basic and 7 minutes
away. A-03 counts as 4 + 5 = 9 minutes, so A-07 goes, and A-03 stays ready for someone in danger.

### Step 4: which hospital?

| Case | Bed |
|---|---|
| Accident, injury or heavy bleeding | Trauma |
| Any other P1, or chest pain | ICU |
| Anything else | General |

Hospitals with a free bed of that kind and the right specialty come first (heart cases: `cardiac`;
accidents and injuries: `trauma`), then the shortest way. The ambulance and the bed are booked **in one
step**. If no suitable bed is free, the ambulance goes anyway and RapidAid keeps looking.

### Calling a unit back for a P1

Sometimes the best unit for a dying patient is already driving to a minor case. RapidAid may call it
back, under strict rules:

- only for a P1, and only from a P3 or P4;
- only if the P1 is reached at least 5 minutes sooner, or no unit is free;
- never if it is within 2 minutes of its patient;
- never twice from the same patient, who also keeps the bed and the place in the queue.

### Surge mode

Normally cases are served one after another. When many wait, that is not the best: the first case may
take the only unit that was close to the second. Surge mode looks at all waiting cases and units
together and finds the best combination. More serious cases are still matched first.

### Road times

They are estimated from the distance, at 30 km/h with some extra for bends. A real road service (OSRM)
can be connected. If it fails, RapidAid uses the estimate again.

## 11. When things go wrong

| Problem | What RapidAid does |
|---|---|
| A driver says no | Asks the next best unit at once. The bed stays held |
| A driver does not answer in 30 seconds | Asks another one, and marks the silent one offline |
| All drivers said no | After 2 minutes, asks again those who refused at least a minute ago, and alerts the dispatcher |
| An ambulance breaks down | Finds another, sends it to where the patient is now, and tells everyone |
| No ambulance is free | The case keeps its place, and gets the next unit |
| No bed is free | The ambulance goes anyway, and the search for a bed continues |
| Two drivers or cases want the same unit or bed | Only one can get it. This was checked with 100 requests at the same moment for 20 units |
| The caller presses SOS twice, or the reply is lost | Still only one case |
| Somebody loses the connection | The screen says so, shows the last known state and reconnects |
| A part of the system stops | The others go on (see part 13) |

## 12. Try the special situations yourself

On your own computer, started with `docker compose up --build`. Use separate browsers.

**A driver says no.** Go online as `driver3` and `driver6`. Send an SOS. Whoever gets the offer presses
**Reject**: the other one is asked.

**A breakdown.** Send an SOS as before and accept it as `driver3`. Go online as `driver6`. As `driver3`,
press **I have arrived**, **Leave for hospital**, **Report a breakdown**, then **I cannot go on**. The
other driver is told to collect the patient from the stopped ambulance, and an alert appears in the
control room.

**Danger in the note.** Send an SOS with **Injury**, awake **Yes**, breathing **Yes**, bleeding **No**,
which would be a P3. Write "he is not responding" as the note. The control room shows a P1 and "Raised
by words in the note".

**A unit is called back.**

1. Only `driver3` is online. As `caller`, send an SOS from **Lake Road** with **Injury** and the answers
   Yes, Yes, No. This is a P3.
2. As `driver3`, press **Accept** and then **Stop** at once, so that the unit stays far away.
3. In another browser, press **Create a caller account**. Send an SOS from **Central Station** with
   awake **No**.
4. The driver sees "Change of plan". The first caller sees "Sending another ambulance".

**Two calls about one accident.** From two caller accounts, send an SOS from the same place with the same
kind and a similar note. In the control room, the newer case says "Maybe the same as". Close it, then
press **Mine is a different emergency** as that caller.

**A major accident with surge mode.** Start the city with its demo (`--profile demo`). Then:

```
docker compose exec demo python -m app.demo accident
```

15 patients call from one place. RapidAid suggests surge mode. Press **Turn on surge mode**, open a case
and read "Surge mode: chosen together with … other case(s)".

**A part fails.** While a trip is running, stop the message system, finish the trip, then start it again:

```
docker compose stop kafka
docker compose start kafka
```

The trip goes on as if nothing happened. The updates arrive later, each one once.

## 13. What runs behind the screens

RapidAid is not one program but several small ones, so that a problem in one does not stop the others.

```mermaid
flowchart LR
    Screens["Screens in the browser"] --> API["API: takes requests"]
    Screens <-->|live picture, positions| Tracking["Tracking"]
    API --> DB[("Database")]
    Dispatcher["Dispatcher: chooses units and beds"] <--> DB
    Tracking --> DB
    DB --> Relay["Relay"] --> Kafka["Message system"]
    Kafka --> Notifications["Notifications"]
    Kafka --> Analytics["Reports"]
```

| Part | Its job | If it stops |
|---|---|---|
| **API** | Saves an SOS and every button press | The app says clearly that nothing was sent |
| **Dispatcher** | Finds units and beds, twice a second | Cases stay saved, and are served when it returns. A second copy can take over |
| **Tracking** | Live map and positions, every second | Trips go on. Screens say "Connection lost" and ask less often in another way |
| **Database** (PostgreSQL) | Keeps everything that must not be lost | Callers are told at once to phone the emergency number |
| **Redis** | Remembers current positions and limits | SOS and booking still work |
| **Relay and Kafka** | Carry messages between programs | Messages wait, then arrive once each |
| **Notifications** | Writes the updates for callers and hospitals | Updates arrive later |
| **Analytics** | Prepares the reports | Reports are late, and can be rebuilt from the messages |

Six of these failures are tested automatically on every change: Kafka, notifications, Redis, the
dispatcher, tracking and the database are each stopped during a trip. No patient may be lost.

## 14. Privacy and safety

**Who can do what**

| | Caller | Driver | Hospital | Dispatcher | Admin |
|---|---|---|---|---|---|
| Send and cancel an SOS | Own | | | Cancel any | |
| See cases | Own | Current trip | Coming to this hospital | All | |
| Read a medical note | Own | During the trip | While the bed is held | All, recorded | Never |
| Accept, reject and drive | | Yes | | | |
| Change free beds | | | Own hospital | | |
| Replace a unit, change severity, surge mode | | | | Yes | |
| See reports and compare strategies | | | | Yes | Yes |
| Add users, hospitals and ambulances | | | | | Yes |
| Read the audit log | | | | | Yes |

The server checks these rules for every request, not only the screens.

- **Medical notes** are stored encrypted. Every time a driver, hospital or dispatcher reads one, it is
  recorded. On the public demo they are not kept at all.
- **Passwords** are never stored, only a fingerprint that cannot be turned back.
- **New accounts** are always callers. Only an administrator can create any other role.
- **Limits** stop abuse: 5 SOS per minute for one caller, and 10 sign-in attempts in 5 minutes for one
  account from one place.
- **The live site** uses an encrypted connection, and its database is backed up every night.

## 15. Every rule and number in one place

| Rule | Value |
|---|---|
| Time for a driver to answer | 30 seconds |
| A driver's position is sent | every 2 seconds |
| A silent unit gets no offers after | 30 seconds |
| A silent free unit is marked offline after | 5 minutes |
| Undo after an SOS | 5 seconds |
| Longest note | 500 characters |
| P1: advanced unit preferred if it arrives within | 15 minutes |
| Advanced unit to a P3 or P4 counts as | 5 minutes slower |
| Last free unit within 3 km counts as | 1 minute slower |
| A waiting P3 or P4 rises one level | every 10 minutes, up to P2 |
| Calling a unit back must save | 5 minutes |
| A unit is not called back when it is within | 2 minutes of its patient |
| Alert: P1 not accepted | 1 minute |
| Alert: no unit found | 2 minutes |
| Alert: no signal during a trip | 1 minute |
| Possible duplicates | within 300 metres and 15 minutes |
| A closed duplicate can be opened again | until 2 hours after its SOS |
| A session lasts | 7 days after the last visit |
| Password length | at least 12 characters |

Some of these times can be changed in the [settings](../backend/app/core/config.py), without
changing the program.

## 16. What RapidAid cannot do

- **It is not for real emergencies.** Data, patients and roads are invented, and nobody medical has
  checked the rules.
- **Callers choose from four fixed places.** The phone's real position is not used.
- **Ambulances in the demo drive in straight lines**, faster than real ones.
- **The administrator can add, but not edit or delete**, users, hospitals and ambulances.
- **There are no text messages, phone calls or push messages.** People must keep the page open.
- **The live site runs on one small server.** If that server stops, the site stops.
- **The word list understands no meaning.** "It feels like an elephant is on his chest" is not
  recognised by it. [How well it works](triage.md)

## 17. Questions and problems

| Question | Answer |
|---|---|
| No ambulance comes | Is a driver online? On your own computer without the demo, all drivers start offline |
| The driver gets no offer | Another unit may suit better, or the page was in the background for too long. Keep it open |
| I signed in as a second person and the first window changed | Both windows are one browser. Use a private window or another browser |
| "Too many attempts. Try again later" | Wait 5 minutes |
| I cannot cancel | The ambulance has already left for the hospital |
| The medical note says "Notes are not kept in the public demo" | That is on purpose, because visitors share accounts |
| "Try the demo" is missing on my computer | It appears only on a public demo. Sign in with an account from part 3 |
| The map is empty | It needs the internet for its pictures. The lists show the same information |
| How do I start again with an empty city? | `docker compose down --volumes`, then start again. This deletes all local data |

**Read more:** [how the screens were designed](design.md) ·
[why it is built this way](decisions) · [the simulator and its results](../simulator/README.md) ·
[the load test](../load-tests/README.md) · [a two-minute tour](demo-script.md)
