// Steady Ground Spokane — page content and interactions
// All resources are stored in arrays below so they're easy to update.

{
  const $ = (s) => document.querySelector(s);

  /* =========================
     TOOLKITS
     ========================= */
  const kits = {
    overwhelm: {
      title: "When feelings are too big, right now",
      lead: "Use these first when emotions are so strong you can't think. They calm the body, which calms the mind.",
      cards: [
        { h: "TIPP: change your body chemistry", w: "Intense panic, rage or despair (from DBT)", s: [
          "Temperature: splash cold water on your face or hold a cool pack to your eyes for 30 seconds.",
          "Intense movement: 5–10 minutes of fast walking, stairs or jumping jacks.",
          "Paced breathing: breathe out longer than you breathe in (in 4, out 6–8).",
          "Paired muscle relaxation: tense a muscle while breathing in, release it while breathing out."] },
        { h: "STOP before you act", w: "An urge to do something you'll regret", s: [
          "Stop. Freeze and don't react.",
          "Take a step back. Breathe. Leave the room if you need to.",
          "Observe what's happening inside and around you.",
          "Proceed mindfully: what would make this better, not worse?"] },
        { h: "5-4-3-2-1 grounding", w: "Racing mind or feeling far away", s: [
          "Name 5 things you can see.", "4 things you can touch.", "3 things you can hear.",
          "2 things you can smell.", "1 thing you can taste, or one kind thing to say to yourself."] },
        { h: "Ride the wave", w: "Sure this feeling will last forever", s: [
          "Emotions rise, peak and fall, usually within minutes if you don't feed them.",
          "Notice where the feeling sits in your body and describe it like a weather report.",
          "Tell yourself: \"This is a wave. I don't have to act on it. It will pass.\""] }
      ]
    },
    depression: {
      title: "Depression",
      lead: "Depression says wait until you feel motivated. These skills flip that: small actions come first, and mood follows.",
      cards: [
        { h: "Behavioral activation", w: "Everything feels pointless or heavy", s: [
          "List small things that used to bring pleasure (music, a shower, sunlight) or accomplishment (dishes, one email).",
          "Schedule one or two a day at a set time, like appointments.",
          "Do them even if you don't feel like it. Rate your mood 0–10 before and after.",
          "After a week, do more of whatever lifted you even a little."] },
        { h: "Thought record", w: "Harsh thoughts on repeat (\"I'm a failure\")", s: [
          "Write the situation and the automatic thought.",
          "Rate how much you believe it, 0–100%.",
          "List evidence for and against it, like a fair judge.",
          "Write a more balanced thought and re-rate how you feel."] },
        { h: "Shrink the task", w: "Getting up feels impossible", s: [
          "Make the first step tiny: sit up, feet on the floor, drink water.",
          "Use a 5-minute rule: you're allowed to stop after 5 minutes.",
          "Count every finished step as a win."] },
        { h: "Self-compassion break", w: "Beating yourself up", s: [
          "Say: \"This is a moment of suffering.\"",
          "Remind yourself: \"Struggling is part of being human. I'm not alone.\"",
          "Ask: \"What would I say to a friend feeling this?\" Say that to yourself."] },
        { h: "Protect the basics", w: "Every day, especially good days", s: [
          "Keep a steady wake-up time, even on weekends.",
          "Get outside light in the first hour after waking.",
          "Eat regularly and move your body a little each day."] }
      ]
    },
    anxiety: {
      title: "Anxiety",
      lead: "Anxiety is an alarm system going off too often. These skills calm the alarm and show your brain that what you fear is survivable.",
      cards: [
        { h: "Paced breathing", w: "Racing heart, tight chest", s: [
          "Breathe in through your nose for 4 counts.",
          "Breathe out slowly for 6–8 counts.",
          "Repeat for 2–5 minutes. Try the breathing circle on the Home page."] },
        { h: "Scheduled worry time", w: "Worries follow you all day", s: [
          "Pick 15 minutes a day for worrying, not near bedtime.",
          "When a worry pops up at other times, jot it down and tell it \"later.\"",
          "During worry time: if you can act, plan one step. If not, practice letting it go."] },
        { h: "Check the thought", w: "Predicting disaster", s: [
          "What's the worst, the best and the most likely outcome?",
          "If the worst happened, how would I cope?",
          "What would I tell a friend with this worry?"] },
        { h: "Fear ladder", w: "Avoiding places, people or tasks", s: [
          "List what you avoid and rate each 0–10 for fear.",
          "Start around a 3. Stay until the anxiety drops by about half.",
          "Repeat until it's easy, then move up one rung."] },
        { h: "Leaves on a stream", w: "Thoughts that won't stop spinning", s: [
          "Picture leaves floating down a stream.",
          "Put each thought on a leaf and watch it drift away.",
          "If you get pulled in, gently come back to the stream."] }
      ]
    },
    adhd: {
      title: "ADHD",
      lead: "ADHD isn't a willpower problem. It's a brain that needs more outside structure, and these skills build it.",
      cards: [
        { h: "Get it out of your head", w: "Forgetting tasks, overwhelmed", s: [
          "Use one place for everything: one notes app or notebook.",
          "Do a daily brain dump, then circle only the top 3 for today.",
          "Set phone reminders for anything with a time."] },
        { h: "Time blocks and timers", w: "Losing track of time", s: [
          "Work in sprints: 15–25 minutes on, 5 off.",
          "Use a visible timer so time feels real.",
          "Plan for tasks to take 1.5 times as long as you think."] },
        { h: "Make starting easier", w: "Stuck and can't begin", s: [
          "Write the first physical step (\"open the doc,\" not \"write paper\").",
          "If it takes under 2 minutes, do it now.",
          "Lay out what you need the night before."] },
        { h: "Body doubling", w: "Can't focus alone", s: [
          "Work next to someone, in person or on video.",
          "Try the library or a coffee shop.",
          "Tell someone your goal and check in when you're done."] }
      ]
    },
    ptsd: {
      title: "PTSD & trauma",
      lead: "After trauma, your nervous system can stay on high alert. These skills bring you back to the present. Trauma-focused therapy helps most with healing; these help you cope along the way.",
      cards: [
        { h: "Anchor in the present", w: "Flashbacks", s: [
          "Say out loud your name, today's date, where you are, and \"I am safe right now.\"",
          "Press your feet into the floor.",
          "Hold something with a strong texture, smell or temperature."] },
        { h: "Window of tolerance", w: "Swinging between on edge and numb", s: [
          "Too high (panic, anger): slow breathing, cool water.",
          "Too low (numb, foggy): movement, cold water, strong flavors, music.",
          "Track which happens more and what brings you back."] },
        { h: "Map your triggers", w: "Reactions that seem to come from nowhere", s: [
          "After a strong reaction, write what happened just before it.",
          "Look for patterns over time.",
          "Plan for known triggers: who to bring, how to leave, which skill to use."] },
        { h: "Nightmares and sleep", w: "Waking up scared", s: [
          "Keep a grounding object and a light by the bed.",
          "After a nightmare, get up, ground yourself and do something calm.",
          "Tell a provider: there are effective treatments for trauma nightmares."] }
      ]
    },
    substance: {
      title: "Substance use",
      lead: "Cravings are strong but temporary. Stopping some substances suddenly (especially alcohol or benzodiazepines) can be medically dangerous, so talk to a clinic or the WA Recovery Help Line (1-866-789-1511) first.",
      cards: [
        { h: "Urge surfing", w: "A craving hits", s: [
          "Notice the urge without acting on it. Where is it in your body?",
          "Breathe and watch it rise, peak and fall.",
          "Most urges pass within about 20–30 minutes."] },
        { h: "HALT check", w: "Before you use", s: [
          "Am I Hungry, Angry, Lonely or Tired?",
          "Meet that need first: eat, vent, call someone, rest."] },
        { h: "Delay, distract, decide", w: "When you feel you have to", s: [
          "Delay 15 minutes.", "Distract: leave, walk, shower, call someone.",
          "Decide after the peak has passed."] },
        { h: "Stay safer", w: "If you do use", s: [
          "Never use alone, and don't mix substances.",
          "Carry naloxone (Narcan) if opioids could be involved.",
          "If someone won't wake up or is barely breathing, call 911."] }
      ]
    },
    stress: {
      title: "Stress & burnout",
      lead: "Stress builds quietly until everything feels urgent. These skills help you sort, rest and recover.",
      cards: [
        { h: "Sort it", w: "Everything feels urgent", s: [
          "List everything on your mind.",
          "Mark each: must do today, can wait, or not mine to carry.",
          "Do one item from the first group, then take a break."] },
        { h: "Real rest", w: "Tired but can't switch off", s: [
          "Take short screen-free breaks: a walk, stretching, music.",
          "Protect your sleep with a regular bedtime.",
          "Schedule one thing a week just for enjoyment."] },
        { h: "Say no kindly", w: "Taking on too much", s: [
          "\"I can't take that on right now, but thank you for asking.\"",
          "Offer what you can: \"I can help next week.\""] }
      ]
    }
  };

  const kitBox = $("#kitBox");
  const showKit = (key) => {
    const k = kits[key];
    kitBox.innerHTML = `
      <h3 style="margin-top:24px;font-size:22px">${k.title}</h3>
      <p class="lead">${k.lead}</p>
      <div class="cards">${k.cards.map(c => `
        <article class="card">
          <h3>${c.h}</h3>
          <p class="when">${c.w}</p>
          <ol>${c.s.map(x => `<li>${x}</li>`).join("")}</ol>
        </article>`).join("")}
      </div>
      <div class="callout">If these skills aren't enough, that's not a failure. You deserve more support. See <a href="#locations">Locations</a> or <a href="#payment">Payment &amp; planning</a>, or call or text 988.</div>`;
  };
  $("#kitSelect").addEventListener("change", (e) => showKit(e.target.value));
  showKit("overwhelm");

  /* =========================
     RESOURCE CARDS
     ========================= */
  const tel = (n) => `<a class="phone" href="tel:${n.replace(/\D/g, "")}">${n}</a>`;
  const card = (r) => `
    <article class="res">
      <h3>${r.n}</h3>
      ${(r.tags || []).map(t => `<span class="tag">${t}</span>`).join("")}
      <p>${r.d}</p>
      ${r.a ? `<p>${r.a}</p>` : ""}
      ${r.p ? `<p>${r.p.map(tel).join(" · ")}</p>` : ""}
      ${r.u ? `<p><a href="${r.u}" target="_blank" rel="noopener">Visit website</a></p>` : ""}
    </article>`;
  const group = (h, intro, list) => `
    <div class="group">
      <h3 style="font-size:20px">${h}</h3>
      ${intro ? `<p class="lead">${intro}</p>` : ""}
      <div class="grid">${list.map(card).join("")}</div>
    </div>`;

  /* ---- Locations ---- */
  const emergency = [
    { n: "Providence Sacred Heart Medical Center", tags: ["Emergency room", "Inpatient psychiatry"], d: "Emergency department with psychiatric emergency care and short-term adult inpatient treatment.", a: "101 W 8th Ave, Spokane, WA 99204", p: ["(509) 474-3131"] },
    { n: "Frontier Behavioral Health: crisis walk-ins", tags: ["No insurance needed"], d: "Accepts crisis walk-ins with no insurance or payment required.", a: "107 S Division St, Spokane, WA 99202", p: ["(509) 838-4651"] },
    { n: "Spokane Regional Stabilization Center", tags: ["24/7", "Adults"], d: "Mental health crisis stabilization, withdrawal management (detox) and co-occurring treatment, run by Pioneer Human Services. Many people are referred by first responders, so call ahead.", a: "1302 W Gardner Ave, Spokane, WA 99201", p: ["(509) 385-4045"] },
    { n: "Inland Northwest Behavioral Health", tags: ["Inpatient"], d: "Psychiatric hospital for teens, adults and older adults. Usually reached through an ER, crisis team or provider referral." }
  ];
  const clinics = [
    { n: "CHAS Health", tags: ["Sliding fee", "Medicaid", "Medication management"], d: "Community clinics with counseling, medication management and psychiatric consultants. Book a primary care visit first and ask for a behavioral health referral.", p: ["(509) 444-8200"], u: "https://chas.org/get-care/behavioral-health" },
    { n: "CHAS Lidgerwood: drop-in assessments", tags: ["No appointment"], d: "Walk in for a behavioral health assessment. No restrictions based on age, diagnosis or insurance. Drop-in hours (per WA 211): Mon noon–3, Tue 9–11am, Thu noon–3, Fri noon–4.", a: "5901 N Lidgerwood St, Spokane, WA 99208", p: ["(509) 444-8200"] },
    { n: "Frontier Behavioral Health", tags: ["Medicaid"], d: "Eastern Washington's largest mental health provider: counseling, medication management and crisis services. Non-crisis care accepts Medicaid.", a: "107 S Division St, Spokane, WA 99202", p: ["(509) 838-4651"] },
    { n: "Catholic Charities Counseling", tags: ["$5–$125 sliding fee", "Medicaid"], d: "Counseling priced by what you can pay.", a: "12 E 5th Ave, Spokane, WA 99202" },
    { n: "Heart-to-Heart Counseling", tags: ["Hardship sliding scale"], d: "Counseling for individuals, couples and families. Weekdays 8am–7pm.", a: "1303 W Maxwell Ave, Spokane, WA 99201" },
    { n: "NAMI Spokane", tags: ["Free", "Support groups"], d: "Free peer-led support groups for people with mental health conditions and their families.", a: "152 S Jefferson St, Suite 100, Spokane, WA 99201", p: ["(509) 838-5515"], u: "https://www.namispokane.org/" }
  ];
  const lines = [
    { n: "988 Suicide & Crisis Lifeline", tags: ["24/7"], d: "Call or text 988. Free and confidential.", p: ["988"], u: "https://988lifeline.org/" },
    { n: "Spokane Regional Crisis Line", tags: ["24/7"], d: "Run by Frontier Behavioral Health. Can send a mobile crisis team to you.", p: ["1-877-266-1818"] },
    { n: "Crisis Text Line", tags: ["24/7", "Text"], d: "Text HOME to 741741." },
    { n: "WA Recovery Help Line", tags: ["24/7", "Substance use"], d: "Support and treatment referrals for substance use, gambling and mental health.", p: ["1-866-789-1511"], u: "https://www.warecoveryhelpline.org/" },
    { n: "The Trevor Project", tags: ["24/7", "LGBTQ+ youth"], d: "Call, or text START to 678678.", p: ["1-866-488-7386"], u: "https://www.thetrevorproject.org/" },
    { n: "Sexual Assault Crisis Line", tags: ["24/7", "Call or text"], d: "Lutheran Community Services, Spokane.", p: ["(509) 624-7273"] }
  ];
  $("#locList").innerHTML =
    group("Emergency & crisis care", "If someone's life is in danger, call 911 first.", emergency) +
    group("Clinics, counseling & support groups", null, clinics) +
    group("Helplines", "Free to call or text. You can stay anonymous.", lines);

  /* ---- Payment ---- */
  const coverage = [
    { n: "Washington Apple Health (Medicaid)", tags: ["Free or low-cost", "Covers mental health"], d: "Covers mental health and substance use treatment, plus medical, dental and vision, for people who qualify by income. Apply any time of year.", p: ["1-855-923-4633"], u: "https://www.wahealthplanfinder.org/" },
    { n: "Sliding-scale fees", tags: ["Pay what you can"], d: "CHAS Health, Catholic Charities and Heart-to-Heart charge based on income. Many private therapists do too. On Psychology Today, look for \"sliding scale\" and ask during a free consultation.", u: "https://www.psychologytoday.com/us/therapists/wa/spokane" },
    { n: "Washington 211", tags: ["Free"], d: "Dial 211 for help finding counseling, food, housing and more near you.", u: "https://search.wa211.org/" }
  ];
  const students = [
    { n: "Spokane Community College", tags: ["Free for students"], d: "10 free counseling sessions for SCC students.", p: ["(509) 533-8611"] },
    { n: "Eastern Washington University", tags: ["No extra cost"], d: "Short-term counseling at no extra cost to registered EWU students." },
    { n: "WSU Spokane Counseling", tags: ["Confidential"], d: "Counseling and medication referrals for WSU Spokane students.", p: ["(509) 358-7740"] }
  ];
  const steps = [
    { n: "1. Get covered", d: "Check if you qualify for Apple Health. It's often free and makes clinics and psychiatry intakes much easier." },
    { n: "2. Pick a door", d: "For medication, start with CHAS or Frontier. For talk therapy, try a sliding-scale clinic or your school's counseling." },
    { n: "3. Ask about cost", d: "Ask what the first (intake) visit costs, since it's sometimes higher, and whether there's a sliding scale." },
    { n: "4. Plan your ride", d: "Book a ride a few days early. See the Health rides tab." }
  ];
  $("#payList").innerHTML =
    group("Ways to pay", null, coverage) +
    group("If you're a college student", "Your tuition may already pay for counseling.", students) +
    group("Planning your first appointment", null, steps);

  /* ---- Rides ---- */
  const rides = [
    { n: "Apple Health medical rides (Special Mobility Services)", tags: ["Free", "Apple Health members"], d: "Free rides to Medicaid-covered appointments if you have a ProviderOne card and no other way to get there. Book at least 2 full business days ahead, up to a month in advance.", p: ["(509) 534-9760", "1-800-892-4817"], u: "https://www.sms1.org/medicaid-transportation" },
    { n: "Spokane Transit (STA) buses", tags: ["Youth 18 & under free", "$1 reduced fare"], d: "Riders 18 and under ride free. Regular fare is $2, and the reduced fare is $1 with a Reduced Fare Connect card (for seniors, people with disabilities, veterans and others). Spending $4 in a day gets unlimited rides for the rest of that day.", u: "https://www.spokanetransit.com/" },
    { n: "STA Paratransit", tags: ["$2 per ride"], d: "Door-to-door van service for people whose disability keeps them from using the regular bus. Eligibility required.", u: "https://www.spokanetransit.com/" },
    { n: "SNAP Resource Rides", tags: ["Free", "65+ or disability"], d: "Free volunteer rides to medical appointments and to pick up prescriptions for low-income adults 65+ or people with disabilities who have no other option. Book 48 hours ahead. Weekdays 8am–4pm.", p: ["(509) 590-3716"] },
    { n: "DAV vans for veterans", tags: ["Free", "Veterans"], d: "Free van rides to Mann-Grandstaff VA Medical Center for veterans without other transportation.", u: "https://www.va.gov/spokane-health-care/dav-vans-transportation-for-veterans/" },
    { n: "Free bus travel training", tags: ["Free", "Open to all"], d: "Special Mobility Services teaches anyone how to use Spokane's buses: new residents, people who no longer drive and English learners." },
    { n: "Cancer Can't", tags: ["Free", "Cancer patients"], d: "Spokane nonprofit offering free volunteer rides to and from medical appointments for people with cancer." }
  ];
  $("#rideList").innerHTML = group("Ride programs", null, rides);

  /* =========================
     BREATHING CIRCLE
     ========================= */
  const orb = $("#orb"), word = $("#bword"), bbtn = $("#bbtn");
  let timer = null;
  const phases = [["Breathe in", 4000, 1], ["Breathe out slowly", 6000, 0.6]];
  const run = (i) => {
    const [w, ms, scale] = phases[i % 2];
    word.textContent = w;
    orb.style.transitionDuration = ms + "ms";
    orb.style.transform = `scale(${scale})`;
    timer = setTimeout(() => run(i + 1), ms);
  };
  bbtn.addEventListener("click", () => {
    if (timer) {
      clearTimeout(timer); timer = null;
      word.textContent = "Nice work"; orb.style.transform = "scale(0.6)";
      bbtn.textContent = "Start breathing";
    } else {
      bbtn.textContent = "Stop"; run(0);
    }
  });

  /* =========================
     COPING PLAN (saved in this browser only)
     ========================= */
  const fields = [
    ["warn", "My early warning signs", "Thoughts, feelings or habits that tell me I'm slipping."],
    ["self", "Things I can do on my own", "Skills from the toolkit that work for me."],
    ["places", "People and places that help me feel better", "A friend to text, the library, a support group."],
    ["people", "People I can ask for help", "Names and numbers."],
    ["pros", "Professionals and crisis lines", "Your clinic or counselor, plus crisis lines."],
    ["safe", "Making my space safer", "Things I can put away or give someone to hold."],
    ["reasons", "My reasons to keep going", "People, pets, plans, small things you love."]
  ];
  const KEY = "steadyground-plan";
  const form = $("#planForm");
  form.innerHTML = fields.map(([id, label, hint]) =>
    `<label for="${id}">${label}<span class="hint">${hint}</span></label><textarea id="${id}"></textarea>`).join("");
  $("#pros").value = "988 Suicide & Crisis Lifeline: call or text 988\nSpokane Regional Crisis Line: 1-877-266-1818\nEmergency: 911";

  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved) fields.forEach(([id]) => { if (saved[id] != null) $("#" + id).value = saved[id]; });
  } catch (e) { /* storage unavailable */ }

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(fields.map(([id]) => [id, $("#" + id).value]))));
      $("#saved").textContent = "Saved in this browser";
    } catch (e) {
      $("#saved").textContent = "Couldn't save here. Use Copy to keep it.";
    }
  };
  let t;
  form.addEventListener("input", () => { clearTimeout(t); t = setTimeout(save, 500); });
  form.addEventListener("submit", (e) => e.preventDefault());

  $("#copyPlan").addEventListener("click", async () => {
    const text = "MY COPING PLAN\n\n" + fields.map(([id, label]) => `${label}:\n${$("#" + id).value.trim() || "—"}`).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      $("#saved").textContent = "Copied. Paste it into your notes app.";
    } catch (e) {
      $("#saved").textContent = "Copy was blocked. Select the text and copy it manually.";
    }
  });

  let confirmClear = false;
  $("#clearPlan").addEventListener("click", () => {
    const b = $("#clearPlan");
    if (!confirmClear) {
      confirmClear = true; b.textContent = "Tap again to clear";
      setTimeout(() => { confirmClear = false; b.textContent = "Clear"; }, 3000);
      return;
    }
    fields.forEach(([id]) => { $("#" + id).value = ""; });
    save(); confirmClear = false; b.textContent = "Clear";
  });

  /* =========================
     TAB ROUTING (#home, #toolkit, ...)
     ========================= */
  const views = ["home", "toolkit", "locations", "payment", "rides"];
  const route = () => {
    const h = location.hash.slice(1);
    const v = views.includes(h) ? h : "home";
    document.querySelectorAll(".view").forEach(s => { s.hidden = s.id !== v; });
    document.querySelectorAll(".tabs a").forEach(a => {
      if (a.getAttribute("href") === "#" + v) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  };
  window.addEventListener("hashchange", route);
  route();
}
