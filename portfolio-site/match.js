// Home, the fax: reads a job posting and answers every requirement it finds. Everything happens in the visitor's browser.
// Only words, no page parts, so it can be tested alone (tools/fax/test_match.mjs).
// yes: proof on this site. part: true, but not finished or not exactly the same. talk: something to ask David. Never add a fact here that is not on the resume or on the site.
const ASKS = [
  ['yes', 'Phones and call routing', /switch ?board|telephone operator|multi-?line|call volumes?|\b(answer|direct|transfer|rout|triag|screen|handl|field)\w*\b[^.;\n]{0,40}\b(calls?|phones?|telephones?)\b|\b(phone|telephone) (system|console|etiquette|skills|experience|operator|use)|call cent(er|re)|telecommunications/i, 'I direct 50+ calls a day through the switchboard at CommonSpirit Health, each one to the right person or department.', '#try-my-job', 'Try the switchboard'],
  ['yes', 'Alarm monitoring', /\balarms?\b/i, 'I monitor the hospital’s security and medical alarms and start the emergency protocols as soon as one sounds.', '#operator', 'See my duties'],
  ['yes', 'Emergency codes', /\bcodes? (blue|red|gray|grey|pink|team|log|lines?|calls?)|\b(emergency|clinical|hospital|medical) codes?\b|\b(emergenc(y|ies)|crisis)\b[^.;\n]{0,30}\b(response|procedures?|situations?|notifications?|calls?|protocols?)|rapid response|\b(activate|initiate|announce)\w*\b[^.;\n]{0,30}\bcodes?\b/i, 'I alert the correct code team when there is an emergency.', '#operator', 'See my duties'],
  ['yes', 'CPR and Basic Life Support', /\bBLS\b|\bCPR\b|basic life support|\bAED\b|first aid/, 'I hold the American Heart Association’s Basic Life Support certificate, good until June 2027.', '#basic-life-support', 'See my training'],
  ['yes', 'Hospital experience', /\b(hospital|health ?care|medical|clinical)\b[^.;\n]{0,24}\b(setting|environment|experience|field|office|background)\b|\bexperience\b[^.;\n]{0,40}\b(hospital|health ?care|medical|clinical)\b/i, 'I have worked at CommonSpirit Health as a Communication Operator since August 2026.', '#experience', 'See my experience'],
  ['yes', 'Customer service', /customer[- ](service|focus|care)|patient (experience|satisfaction|inquir\w+|questions)|guest (services?|relations)|hospitality|service excellence|courteous|friendly|\bgreet/i, 'I answer 50+ hospital calls a day, and I help each caller reach the person they need.', '#experience', 'Hear a few calls'],
  ['yes', 'Clear communication', /\bcommunicat(e|ion|ions|ing|or)\b(?! (operator|center|department))|\b(verbal|written|interpersonal) |clear(ly)? (speech|speaking|speak|voice)|speaking voice|\bgrammar\b|listening/i, 'I speak with callers on every shift, and I teach 90-minute workshops to 15+ students.', '#developer-groups', 'See my workshops'],
  ['yes', 'Calm in a fast pace', /fast[- ]paced|under (pressure|stress)|\bstress|\bcalm|\bcomposure|multi-?task|\bprioriti[sz]|interruptions?|high[- ]volume|time management|busy/i, 'I handle calls, alarms and emergency codes on one shift. I have also performed live for 3.5 million spectators.', '#new-york', 'See the parade'],
  ['yes', 'Privacy', /\bHIPAA\b|confidential|privacy|protected health|\bPHI\b|sensitive information/i, 'I handle private hospital calls on every shift, and I hold the Google Cybersecurity certificate.', '#certificates', 'See my certificates'],
  ['yes', 'Teamwork', /team ?(work|player|member|environment|oriented)|\bcollaborat|work(ing)? (well )?with others|part of (a|the|our) team|cooperat/i, 'My 210-member band won its class at Bands of America. Every part had to be right, together.', '#bands-of-america', 'See the awards'],
  ['yes', 'Accuracy', /attention to detail|detail[- ]oriented|\baccura(te|cy)|organi[sz](ed|ation skills|ational skills)/i, 'One wrong transfer costs a caller time. State judges gave me Kentucky’s highest music rating on three instruments.', '#ratings', 'See my ratings'],
  ['yes', 'Problem solving', /problem[- ]solv|solv\w+ problems|critical thinking|\bjudg(e)?ment\b|analytical|decision[- ]making/i, 'The Harvard Crimson recognized my analytical thinking and creative problem-solving at its Global Case Competition.', '#certificates', 'See the certificate'],
  ['yes', 'High school diploma', /high school|\bGED\b|\bH\.?S\.? diploma/i, 'Honors Diploma, Summa Cum Laude, North Hardin High School.', '#education', 'See my education'],
  ['yes', 'Help desk and IT support', /help ?desk|service desk|(technical|IT|desktop|user) support|troubleshoot|ticketing|\btickets?\b/i, 'I hold the Google IT Support certificate: networking, Linux, system administration and troubleshooting.', '#certificates', 'See my certificates'],
  ['yes', 'Cybersecurity', /cyber ?security|information security|\bSIEM\b|intrusion|vulnerabilit/i, 'I hold the Google Cybersecurity certificate and work with SIEM tools and intrusion detection.', '#skills', 'See my skills'],
  ['yes', 'Computer skills', /\bcomputers?\b|data entry|\b(learn|use|navigate|operate)\w*\b[^.;\n]{0,24}\b(software|systems|technology|applications)\b|technical skills|proficien\w+ (with|in) [^.;\n]{0,20}(software|technology|systems)/i, 'I hold four Google Career Certificates and work with spreadsheets, SQL, Python and Linux.', '#skills', 'See my skills'],
  ['yes', 'Data and reports', /\bSQL\b|tableau|power ?bi|data (analy\w+|report\w*|visuali\w+)|dashboards?|statistic|\b(run|prepare|create|generate)\w*\b[^.;\n]{0,20}\breports?\b/i, 'I hold the Google Data Analytics and Advanced Data Analytics certificates, and I work with SQL and Tableau.', '#skills', 'See my skills'],
  ['yes', 'Websites and programming', /\bpython\b|javascript|\bHTML\b|\bCSS\b|web (develop|design)\w*|website|programming|software develop\w*|\bgit(hub)?\b/i, 'I built a 3D Mars simulation for NASA’s Hackathon and two restaurant websites that are live today.', '#projects', 'See my projects'],
  ['yes', 'Cloud and AI', /\bcloud\b|\bGCP\b|artificial intelligence|\bAI\b|machine learning|\bGPUs?\b|nvidia/, 'I run AI workloads on NVIDIA GPUs and apply privacy and security controls to AI agents.', '#gpu-cloud', 'See the work'],
  ['yes', 'Teaching and leadership', /\b(train|teach|mentor|coach|onboard)\w*\b[^.;\n]{0,24}\b(staff|new|others|employees|team|students|colleagues|users)\b|mentor\w*|leadership|\blead (a|the) (team|group)/i, 'I founded a Google Developer Groups chapter at Harvard and lead its 90-minute workshops.', '#developer-groups', 'See my role'],
  ['yes', 'Care for people', /compassion|empath|\bkind(ness)?\b|\brespect(ful)?\b|dignity|patience/i, 'I chose healthcare because of the people in it. My cover letter tells you why.', '#my-resumes', 'Read my cover letter'],

  ['part', 'Years of experience', /\b(\d+|one|two|three|four|five|six)\b ?(\(\d+\))? ?(\+|to|-|–|or)? ?(\d+|two|three|four|five|more)? ?\+? ?years?\b[^.;\n]{0,70}\b(experience|field|setting|environment|office|work)\b|\bexperience\b[^.;\n]{0,40}\byears?\b/i, 'I started in hospital communication in August 2026, and I handle 50+ calls a day.', '#experience', 'See my experience'],
  ['part', 'Bachelor’s degree', /\bbachelor|\bB\.A\.|\bB\.S\.|\bBA\/BS\b|undergraduate degree|college degree|four-year degree/i, 'In progress: business administration at Harvard Extension School, on the honor roll, expected in May 2030.', '#education', 'See my education'],
  ['part', 'Associate degree', /\bassociate(’|')?s? degree|\bsome college|two-year degree/i, 'In progress: I start at the University of Arizona Global Campus in January 2027 and expect to finish in December 2027.', '#education', 'See my education'],
  ['part', 'Paging and on-call lists', /\bpag(ing|ers?|es)\b|overhead announce|on-?call (schedules?|lists?|rosters?|staff|providers?|physicians?)|\bspok\b|amcom|tiger ?connect|xtend/i, 'I contact the code teams today. Tell me which paging system you use, and I’ll prepare before I start.', '#operator', 'See my duties'],
  ['part', 'Security dispatch', /\bdispatch|\bCCTV\b|security (desk|office|officers?|department|staff|guards?)|two-?way radio/i, 'I monitor the security alarms and start the response. Ask me how I would use your dispatch system.', '#operator', 'See my duties'],
  ['part', 'Medical terminology', /medical terminology|medical terms/i, 'I have no course certificate yet. I connect callers with hospital departments on every shift.', '#try-my-job', 'Try the switchboard'],
  ['part', 'Microsoft Office', /microsoft|ms office|\boutlook\b|\bexcel\b|powerpoint|office suite/i, 'I work with spreadsheets, SQL and Tableau. Ask me about the other Office programs.', '#skills', 'See my skills'],
  ['part', 'IT certificates and tools', /comptia|\bA\+ ?(cert|\b)|network\+|security\+|active directory|\bITIL\b|windows (10|11|server)/i, 'My certificates are Google IT Support and Google Cybersecurity. I’m ready to add the ones you need.', '#certificates', 'See my certificates'],

  ['talk', 'Shifts, nights and weekends', /\bweekends?\b|\bholidays?\b(?! pay)|\bnights?\b|\bevenings?\b|overnight|rotating|24\/7|24 hours|\bshifts?\b|per diem|inclement/i, 'Tell me the schedule you need to fill, and I’ll give you a straight answer.'],
  ['talk', 'Patient record system', /\bepic\b|\bcerner\b|meditech|\bE[HM]R\b|electronic (health|medical) records?|mychart/i, 'Tell me which system you use. I learn new software quickly, and I have 13 certificates to show for it.'],
  ['talk', 'Scheduling and registration', /\b(patient )?(registration|admitting)\b|\bregister(ing)?\b[^.;\n]{0,20}\bpatients?|\bschedul\w+\b[^.;\n]{0,30}\b(appointments?|patients?|visits?)\b|\bappointments?\b|check-?(in|out)\b/i, 'I connect callers with these teams today. I’d like to hear how your desk works.'],
  ['talk', 'Insurance and billing', /insurance (verif\w+|eligib\w+|referral\w*|information|details|carriers?|companies|plans?|polic\w+)|\bverif\w+\b[^.;\n]{0,30}\binsurance|(prior|pre)-? ?authori[sz]ations?|co-?pay\w*|\bbilling\b|\bprocess\w*\b[^.;\n]{0,14}\bpayments?/i, 'I study business administration. Ask me how I would learn your billing process.'],
  ['talk', 'Languages', /bilingual|multilingual|\bspanish\b|portuguese|haitian|creole|vietnamese|mandarin|cantonese|\binterpret(er|ers|ing|ation)\b|second language|\bTT[YD]\b|\bTDD\b/i, 'Ask me about this on the phone, and hear how I speak with callers.'],
  ['talk', 'Lifting and standing', /\blift(ing)?\b|\b(lbs?|pounds)\b|prolonged (sitting|standing)|physical (demands|requirements)/i, 'Tell me what the day asks for, and I’ll give you a straight answer.'],
  ['talk', 'Driver’s license', /driver(’|')?s licen[sc]e|reliable transportation/i, 'Ask me about this in the interview.'],
  ['talk', 'Clinical license', /\bR\.?N\.?\b(?!\w)|\bLPN\b|\bCNA\b|\bEMT\b|\bCMA\b|registered nurse|nursing (license|degree)|(nursing|medical) assistant cert\w*|phlebotom/, 'I don’t hold a clinical license. I support the people who do, on every shift.'],
];

// parts of a posting that are about the employer, not about the job
const SKIP = /equal (employment )?opportunit|protected veteran|without regard to|\b(we|our) (offer|benefits)|\bbenefits (include|package|eligib)|tuition|paid time off|401|dental|salary range|pay range|sign-?on bonus|dress code|code of (conduct|ethics)/i;
const tidy = s => s.replace(/^[\s•·▪●○*\-–—>]+/, '').replace(/^\d+[.)]\s+/, '').replace(/\s+/g, ' ').trim();

// the part of the line around what was found, short enough to read at a glance
function quote(line, at, length) {
  const MOST = 92; if (line.length <= MOST) return line;
  let a = Math.max(0, at - 26), b = Math.min(line.length, Math.max(at + length, a + MOST)); if (b - a > MOST + 20) b = a + MOST + 20;
  if (a > 0) a = line.indexOf(' ', a) + 1; if (b < line.length) b = line.lastIndexOf(' ', b);
  return (a > 0 ? '… ' : '') + line.slice(a, b).replace(/[,;:]$/, '') + (b < line.length ? ' …' : '');
}

export function read(text) {
  const clean = String(text || '').slice(0, 30000).normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, ''), words = (clean.match(/\S+/g) || []).length;
  const lines = clean.split(/\n+|(?<=[.;!?])\s+(?=[A-Z•])/).map(tidy).filter(s => s && !SKIP.test(s)), order = [...lines.slice(1), ...lines.slice(0, 1)], found = [];          // the first line is often the name of the job, so it is the last place to look
  for (const [kind, title, sign, answer, link = '', label = ''] of ASKS) for (const line of order) { const m = sign.exec(line); if (m) { found.push({ kind, title, said: quote(line, m.index, m[0].length), answer, link, label }); break; } }
  // the name of the job: a line that says so, or a short first line
  const named = /^(?:job title|title|position|role|job)\s*[:–-]\s*(.{3,60})$/im.exec(clean)?.[1], first = lines[0] || '';
  const role = tidy(named || (first.length <= 60 && lines.length > 1 && !/[.!?:]$/.test(first) ? first : '')).replace(/[^\p{L}\p{N} &'’.,/()-]/gu, '').trim().slice(0, 60);
  return { words, role, found, yes: found.filter(f => f.kind === 'yes').length, part: found.filter(f => f.kind === 'part').length, talk: found.filter(f => f.kind === 'talk').length };
}

// Four example postings, in our own words, after real ones from Boston-area hospitals (see README)
export const EXAMPLES = {
  'Hospital Operator': `Hospital Switchboard Operator
Answer and direct a high volume of calls through the switchboard, and transfer each one to the right place.
Activate emergency codes and keep the code log.
Monitor hospital alarms and notify security when one sounds.
Send pages and keep the on-call schedules up to date.
Keep patient information confidential and follow HIPAA.
High school diploma or equivalent.
One year of experience in a business or medical setting with heavy phone use.
Customer service experience required.
Clear speech, patience and good judgment under pressure.
Flexible for weekends and holidays.`,
  'Patient Access': `Patient Access Representative
Greet patients and families in a professional and friendly way.
Collect patient details, verify insurance and explain hospital policies.
Schedule appointments in the electronic medical record system.
High school diploma or equivalent.
One to two years of experience in registration or a medical office preferred.
Knowledge of medical terminology is a plus.
Comfortable in a fast-paced setting, with strong communication skills.
Attention to detail and problem-solving skills.
Basic computer skills.`,
  'Front Desk': `Patient Service Coordinator
Answer phones, check in patients and schedule visits.
Work with providers and insurance companies on referrals and prior authorizations.
Protect patient privacy at all times.
High school diploma required, some college preferred.
Three years of office experience.
Advanced Microsoft Office skills.
Strong customer service, organizational skills and teamwork.
Able to multitask in a busy clinic.`,
  'IT Service Desk': `Hospital IT Service Desk Analyst
First contact for staff who call the service desk, by phone and by ticket.
Troubleshoot computers, printers and network problems.
Support users of the electronic health record.
Associate degree or equivalent experience.
CompTIA A+ or a similar certificate preferred.
Knowledge of cybersecurity basics and Active Directory.
Explain technical steps clearly to clinical staff, with patience and strong communication skills.
Rotating evening and weekend shifts.`,
};
