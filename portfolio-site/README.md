# David Juni's portfolio

Four pages in one site: Home, Experience, Projects and Contact. A 3D rocket flies from the clouds to space as you scroll.

- `index.html` has all the words and links.
- Home's first screen: the rocket flies across it and its six windows are links (`#rooms` in index.html, `names()` in scene.js, `.stop.hero` at the end of styles.css). Camera: `SHOTS.hero` (computer) and `SHOTS.heroTall` (phone, upright tablet); the 3D name stands at `NAMEAT`. On a phone the whole rocket stands at a slant between the name and the words: `slant()` works out the tilt and size from the room there is, and each name stands beside its window (a name without room on the left goes to the right). In a small or sideways window `level()` does the same for the lying rocket. What stands behind a window is moved so that it is seen in the middle of the glass (`GLASS`, `DEEP`). David opens the site in Instagram's browser on an iPhone: check at 402x768. After every change to scene.js, look at all 31 sections in 3D, not only the one you changed: `tools/checks/allsec.js` page by page, then `allsheet.py` puts them on one sheet. (On Jan 1, 2027 a comment placed in the middle of a line switched off the rocket's tilt, and most worlds were missing for an hour.) main.js lights the windows one after another until the visitor points at one. Without 3D: `img/view-rocket-2.webp` and `view-rocket-tall-2.webp` (a changed picture needs a new name); when you retake them, `tools/stills/stills.js` also prints the places of the window names for `ROOM` in stills.js.
- `styles.css` has the look. `--signal` is the orange, saved for the resume button and the hospital window.
- `main.js` switches pages, follows the scroll, opens the certificates and downloads the resume.
- `certificates/` has the 13 certificate PDFs the site opens.
- `resumes/` has the one resume every button downloads (made by tools/resumes/netflix/make.py). When it changes, replace the PDF and keep the same file name.
- `scene.js` is the 3D view. `SHOTS` at the top lists every camera stop.
- `worlds.js` and `worlds/` are the places behind the windows: the hospital call room, Mars, the Saigon street, the wok kitchen, the GPU data center and the Google Developer Groups workshop. Each is a picture drawn all around one point (`.webp`) plus how far away everything in it is (`.json`). Rain, steam, fire and lights are live. `INSIDE` in `scene.js` says which stop goes into which world.
- `sound.js` makes the quiet sound. It is off until the visitor turns it on. No files, no music.
- `game.js` is "Try my job" on the Experience page: five made-up calls, six departments. The calls are listed at the top.
- `extras.js` has the smoke, call lines, certificates, small rockets, graduation cap and the moving things in the windows. `glow.js` has the glow.
- `rocket.json` is the 3D rocket. `img/hull6.webp` and `img/bay6-*.webp` are its paint and light: they only fit this rocket, so give them new names when the rocket changes.
- `clips/pane-*.mp4` are the moving windows on Home. `tools/pan.py` makes them from a world, `tools/record_site.js` from a website.

It needs no build step. Put the folder on any web host.

## Credits

- Earth pictures: NASA Blue Marble and Black Marble.
- The NASA, NVIDIA, Google and Harvard logos (`img/logo-*.svg`) belong to their owners. David confirmed permission for NASA, NVIDIA and Google, and asked for the Harvard one.
- 3D in the browser: three.js (MIT, `vendor/three/LICENSE`).
- Typeface: Host Grotesk (SIL Open Font License, `fonts/OFL.txt`).
- Rocket, cargo, clouds, hull paint and the six worlds: made for this site.

## Newer parts
- `books.js`: Education, the flying books and the four schools you can pick (`blender/world_river.py`).
- `street.js`: Home, the hospital across the wet street (`blender/world_front.py`, the same building as `world_hospital.py` without the desk). The power comes on room by room, the phone rings, the bubble says who is calling (`DESK` in `game.js`, made-up calls) and a light runs to the room. A click on a room calls it, and a new name on the roof switches the power on again.
- `control.js`: Professional Skills, mission control (`blender/world_control.py`). Six small screens, one per group of skills; the picked one plays on the giant screen as a canvas scene. `GROUPS` holds the words and numbers and must match the list in index.html.
- Every place also has a `-tiny.webp` (768 wide) that shows first while the full picture loads. Make a new one when a place is drawn again.
- `visor.js`: Experience, the photos and videos in the space suit's visor (`blender/world_suit.py`). `SEEN` lists what plays; `part` is the piece of a photo the visor shows. Other people's name badges are blurred in the pictures.
- `pulse.js` and `cpr.js`: Basic Life Support, the heart of blood cells and the pace (100 to 120 pushes a minute, 30 in a round).
- `extras.js`, `createCrew`: the four formations of the fifteen small rockets.
- `bands.js`: the hospital wristbands around the rocket (`#reasons`, "8 things hospitals ask for"). The words come from `.asks` in `index.html`. A `.tagband` link with `data-ask` in another section opens the matching one.
- `#sign` on Home: a visitor types a hospital's name, it lights up on the 3D roof (`sign` in worlds.js) and the texts with `data-for` use it. Nothing is sent or stored.
- `img/proof-*.webp`: the round window beside the wristbands, pictures of the site's own scenes.
- `#grand-nationals`: Bands of America results from marching.musicforall.org (Clarksville 2017, Grand Nationals 2018) and okmarching.com (Grand Nationals 2017); Kentucky state finals 2015 to 2018 from kyband.com.
- `balloon.js`: the number balloons over the Macy's parade, one for each stop of `#route`. Facts: Associated Press, May 8, 2014 (10 bands from more than 175 applicants, 3.5 million spectators, 50 million viewers) and WLKY (210 band members, $100,000 raised by the community). `#bands-of-america`: official results of the 2015 Dayton Regional on marching.musicforall.org (1st in Class AA, 3rd in finals, three class awards) and kyband.com (2nd, Class 5A state finals 2015).
- Certificates: the order in `index.html` and `FILES` and `PAPER` in `extras.js` must match. `img/certs2.webp` is the 2048 x 2048 sheet.
- `tour.js`: the 60-second tour (`#watch` on Home, `#tour` box). Its steps are listed in `main.js`.
- `wow.js`: the big moment of a world, started by the `#wow` button. A section gets one with `data-wow="words on the button"` (meteors, lanterns, dragon fire, confetti, fireworks).
- `shift.js`: "What I do on every shift" (`#shift` rows): calls, alarms, code team in the hospital world.
- `city.js`: GPU Cloud (`#chip` rows): containers, fan and power, shield with agents.
- `launch.js`: Google Program: the "Launch an App" button.

## The fax on Home (#fax)
A visitor pastes a job posting. `match.js` reads it in the browser (nothing is sent or stored) and finds which lines David can prove, `fax.js` prints the answer and opens the whole page to read, print or copy. Answers only use facts from the resume or this site: change them in `match.js`, then run `tools/fax/test_match.mjs`. The machine is a picture from `blender/fax_big.py`.

## Without 3D graphics
Computers without a graphics card (many at hospitals) get still pictures of every stop instead of 3D: `stills.js` and `img/view-*.webp`. `scene.js` decides: no WebGL, a software renderer, or frames that take a third of a second or more. `?3d` in the address asks for 3D all the same. When a scene or a camera place changes, take its picture again: `tools/stills/stills.js`, then `webp.py`.

## Project stories
Wall-Life, Pho Saigon and Golden Wok each have four chapters (`ul.rows.story`): The Goal, What I Built, The Hard Part, For Your Hospital. The facts come from the README of each project.

## Contact
- `phone.js` is the orange phone in real 3D (`phone.json`, soft shadows in `img/phone-shade.webp`), made by `blender/phone_live.py` and packed with gltfpack (`-cc -kn -km -kv -vp 14 -vtf`). It has its own light and is drawn over the scene.
- `contact.js` holds the nine answers (texts are the `say-1` to `say-9` templates in `index.html`), calling, and the interview letter. The letter opens the visitor's own email app. The website itself sends and stores nothing.
- `resumes/David-Juni-Cover-Letter.pdf` (tools/resumes/cover-letter/make.py) and its picture `img/cover-letter-white.webp` stand beside it in #my-resumes.
- `img/resume-white.webp` is a picture of the resume PDF. When the resume changes, make it again under a new name.
