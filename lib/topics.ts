/**
 * topics.ts: browse-by-topic pages (Entry 47). 9 categories, each with subtopics. Every knowledge page
 * (knowledge/<slug>.md) belongs to exactly one subtopic (checked by `npm run check:topics`).
 *
 * Strict source rule: the topic pages show only facts from our approved sources. Page titles,
 * links and "checked" dates come from the knowledge files and lib/data/page-checks.json; the "Who
 * can help" card comes from lib/data/directory.json (office descriptions verified word for word).
 * Nothing here is a fact: names, icons, and the questions below are navigation. Every question is
 * a preset that's tested live (tests/preset-questions.json) and must be answered by our sources.
 */
import type { LucideIcon } from "lucide-react";
import {
  AccessibilityIcon,
  AppleIcon,
  ArrowRightLeftIcon,
  BabyIcon,
  BedDoubleIcon,
  BriefcaseBusinessIcon,
  BriefcaseIcon,
  CalendarCheckIcon,
  CalendarClockIcon,
  CarIcon,
  DoorOpenIcon,
  DumbbellIcon,
  FileBadgeIcon,
  FilePenIcon,
  FileTextIcon,
  GlobeIcon,
  GraduationCapIcon,
  HandCoinsIcon,
  HandHeartIcon,
  HandHelpingIcon,
  HeartHandshakeIcon,
  HeartPulseIcon,
  KeyRoundIcon,
  LandmarkIcon,
  LaptopIcon,
  LibraryIcon,
  LifeBuoyIcon,
  MapIcon,
  MedalIcon,
  PackageSearchIcon,
  PenLineIcon,
  PlaneIcon,
  ReceiptIcon,
  ScaleIcon,
  ShieldCheckIcon,
  ShieldAlertIcon,
  SproutIcon,
  StethoscopeIcon,
  StoreIcon,
  TrophyIcon,
  UserRoundIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";

export type Subtopic = {
  slug: string;
  name: string;
  icon: LucideIcon;
  pages: string[]; // knowledge/<slug>.md
  office: string | null; // an office name in lib/data/directory.json, or null if none matches
  // Show the office card without its description, when that description is about something else
  // (Lost & Found: the Parking description is about permits). No text is written in its place.
  hideOfficeDescription?: boolean;
  questions: string[]; // "Common questions" (start a new chat)
  alsoAsk: string[]; // "You can also ask"
};
export type Category = { slug: string; name: string; icon: LucideIcon; subtopics: Subtopic[] };

export const TOPICS: Category[] = [
  {
    slug: "academics",
    name: "Academics",
    icon: GraduationCapIcon,
    subtopics: [
      {
        slug: "registration",
        name: "Registration & Classes",
        icon: CalendarCheckIcon,
        pages: ["using-academics", "permission-to-add", "waitlisting", "student-unit-load", "enrollment-options", "dropping-and-withdrawing", "repeating-courses", "concurrent-enrollment", "schedule-of-classes", "holds-and-to-do-lists"],
        office: "Enrollment Services",
        questions: ["How do I add a class after the semester starts?", "How does waitlisting work?", "How many units can I take in a semester?", "How do I drop a class?"],
        alsoAsk: ["Can I repeat a course to improve my grade?", "What does hybrid mean on the schedule of classes?"],
      },
      {
        slug: "dates-and-deadlines",
        name: "Dates & Deadlines",
        icon: CalendarClockIcon,
        pages: ["enrollment-key-dates", "academic-calendar", "final-exam-schedule"],
        office: "Enrollment Services",
        questions: ["When is the add/drop deadline for spring?", "When is the last day to withdraw from a class?", "Where can I find the final exam schedule?", "When does the spring semester start?"],
        alsoAsk: ["When is the last day to add a class in spring?", "When is the fee payment deadline for spring?"],
      },
      {
        slug: "records-and-transcripts",
        name: "Records & Transcripts",
        icon: FileTextIcon,
        pages: ["transcripts", "enrollment-verification", "grades-and-grading", "ferpa", "preferred-first-name", "academic-standing"],
        office: "Student Records (Office of the Registrar)",
        questions: ["How do I order an official transcript?", "How do I get an enrollment verification?", "How do I change my name on my records?", "What is academic probation?"],
        alsoAsk: ["How do I set a preferred first name?", "What is FERPA?"],
      },
      {
        slug: "majors-and-advising",
        name: "Majors & Advising",
        icon: GraduationCapIcon,
        pages: ["change-of-major", "declare-a-major", "computer-science-bs", "engineering-major-requirements", "ge-requirements", "university-honors", "academic-advising"],
        office: "University Center for Undergraduate Advising (UCUA)",
        questions: ["How do I change my major?", "How do I declare a major?", "How many GE units do I need?", "Where do I find the advising center for my major?"],
        alsoAsk: ["What are the requirements for the computer science major?", "What is University Honors?"],
      },
      {
        slug: "tutoring-and-writing",
        name: "Tutoring & Writing",
        icon: PenLineIcon,
        pages: ["tutoring", "writing-center", "supplemental-instruction"],
        office: "The Learning Center (tutoring)",
        questions: ["How do I book a Writing Center appointment?", "Is there free tutoring on campus?", "What is Supplemental Instruction?", "Where is The Learning Center?"],
        alsoAsk: ["Can I get tutoring for a math class?", "Does the Writing Center help with essays?"],
      },
      {
        slug: "library",
        name: "Library",
        icon: LibraryIcon,
        pages: ["library-circulation-desk", "library-research-desk", "library-reserves", "library-services-for-students", "library-services", "library-study-areas", "library-study-spaces"],
        office: "University Library",
        questions: ["What are the library's research desk hours?", "How do I borrow a book from the library?", "Where can I study quietly on campus?", "How do I use course reserves at the library?"],
        alsoAsk: ["Where are the group study areas in the library?", "What services does the library offer students?"],
      },
      {
        slug: "graduation",
        name: "Graduation",
        icon: MedalIcon,
        pages: ["apply-to-graduate", "commencement-faq", "commencement-ceremony-schedules"],
        office: "Commencement",
        questions: ["How do I apply to graduate?", "When is commencement?", "Where is the commencement ceremony held?", "When is the deadline to apply to graduate?"],
        alsoAsk: ["Can I walk in commencement if I'm missing a class?", "How do I find my commencement ceremony time?"],
      },
    ],
  },
  {
    slug: "new-students",
    name: "New Students",
    icon: DoorOpenIcon,
    subtopics: [
      {
        slug: "applying",
        name: "Applying to CSULB",
        icon: FilePenIcon,
        pages: ["first-year-application-process", "first-year-admission-eligibility", "transfer-application-process", "transfer-admission-eligibility", "impaction"],
        office: "Admissions",
        questions: ["How do I apply to CSULB as a first-year student?", "How do I apply as a transfer student?", "What does impaction mean?", "What are the admission requirements for first-year students?"],
        alsoAsk: ["What GPA do transfer students need?", "Is my major impacted?"],
      },
      {
        slug: "transfer-and-test-credit",
        name: "Transfer & Test Credit",
        icon: ArrowRightLeftIcon,
        pages: ["transfer-credit", "test-credit-ap-ib"],
        office: "Admissions",
        questions: ["Do AP exam scores give college credit?", "How do I get transfer credit for community college classes?", "Does IB give credit at CSULB?", "How do I send my AP scores?"],
        alsoAsk: ["Will my community college GE courses transfer?", "Do CLEP exams count for credit?"],
      },
      {
        slug: "after-youre-admitted",
        name: "After You're Admitted",
        icon: DoorOpenIcon,
        pages: ["newly-admitted-first-year", "newly-admitted-transfers", "orientation-soar", "campus-tours"],
        office: "Student Orientation, Advising, and Registration (SOAR)",
        questions: ["What do I do after I'm admitted as a first-year student?", "What are the next steps for newly admitted transfers?", "How do I sign up for SOAR orientation?", "How do I schedule a campus tour?"],
        alsoAsk: ["Is SOAR required?", "How do I accept my admission offer?"],
      },
    ],
  },
  {
    slug: "money",
    name: "Money",
    icon: WalletIcon,
    subtopics: [
      {
        slug: "financial-aid",
        name: "Financial Aid",
        icon: HandCoinsIcon,
        pages: ["financial-aid", "how-to-apply-for-aid", "fafsa-cadaa", "sap-financial-aid", "cross-enrollment"],
        office: "Financial Aid and Scholarships",
        questions: ["How do I check my financial aid status?", "How do I apply for financial aid?", "What is satisfactory academic progress for financial aid?", "Where can I get help with the FAFSA?"],
        alsoAsk: ["What is CSULB's FAFSA school code?", "Can I get financial aid for classes at a community college?"],
      },
      {
        slug: "scholarships-and-work-study",
        name: "Scholarships & Work-Study",
        icon: TrophyIcon,
        pages: ["scholarships", "federal-work-study"],
        office: "Financial Aid and Scholarships",
        questions: ["How do I apply for scholarships?", "What is Federal Work-Study?", "How do I find a work-study job?", "When is the scholarship application deadline?"],
        alsoAsk: ["Who is eligible for Federal Work-Study?", "Where do I find the CSULB scholarship application?"],
      },
      {
        slug: "tuition-and-payments",
        name: "Tuition & Payments",
        icon: ReceiptIcon,
        pages: ["tuition-and-fees", "tuition-payments", "residency-for-tuition"],
        office: "Student Financial Services (tuition and fee payments)",
        questions: ["How much is tuition for a semester?", "How do I pay my tuition fees online?", "Is there a payment plan?", "How do I get residency for tuition?"],
        alsoAsk: ["When is the tuition payment deadline?", "What fees are included in tuition?"],
      },
    ],
  },
  {
    slug: "campus-life",
    name: "Campus Life",
    icon: LandmarkIcon,
    subtopics: [
      {
        slug: "housing-and-dining",
        name: "Housing & Dining",
        icon: BedDoubleIcon,
        pages: ["apply-for-housing", "housing-rates", "residential-dining"],
        office: "Housing & Residential Life",
        questions: ["How do I apply for on-campus housing?", "How much does on-campus housing cost?", "What meal plans are available?", "When is the housing application deadline?"],
        alsoAsk: ["Where do residents eat on campus?", "Do I need a meal plan if I live on campus?"],
      },
      {
        slug: "food-books-and-id",
        name: "Food, Books & ID Card",
        icon: StoreIcon,
        pages: ["food-services", "day-1-textbook-access", "get-your-id", "id-card-faqs"],
        office: "Beach Shops (bookstore and campus dining)",
        questions: ["Where can I eat on campus?", "How does Day 1 Textbook Access work?", "How do I get my student ID card?", "How do I replace a lost ID card?"],
        alsoAsk: ["How do I opt out of Day 1 Textbook Access?", "How much does a replacement ID card cost?"],
      },
      {
        slug: "parking-and-transportation",
        name: "Parking & Transportation",
        icon: CarIcon,
        pages: ["parking-permit-fees", "parking-permit-information", "parking-shuttle", "parking-citation-appeal", "parking-citations-faq", "go-beach-bus-pass"],
        office: "Parking & Transportation Services",
        questions: ["How much is a semester student parking permit?", "How do I appeal a parking citation?", "Is there a campus shuttle?", "How do I get a discounted bus pass?"],
        alsoAsk: ["How do I buy a parking permit?", "Is there a daily parking permit?"],
      },
      {
        slug: "finding-your-way",
        name: "Finding Your Way",
        icon: MapIcon,
        pages: ["building-names-codes", "asi-maps-hours"],
        office: "Associated Students, Inc. (ASI)",
        questions: ["What building does the code ECS stand for?", "Where can I find a campus map?", "What are the University Student Union hours?", "What does the building code LA5 mean?"],
        alsoAsk: ["Where is the University Student Union?", "What building is VEC?"],
      },
      {
        slug: "lost-and-found",
        name: "Lost & Found",
        icon: PackageSearchIcon,
        pages: ["lost-and-found"],
        office: "Parking & Transportation Services", // the page is run by Parking Operations (team decision, Entry 47)
        hideOfficeDescription: true, // its directory description is about paperless permits
        questions: ["Where is lost and found on campus?", "How do I claim a lost item?", "How long does lost and found keep items?", "Where can I turn in something I found?"],
        alsoAsk: ["What are the lost and found hours?", "Do I need an ID to pick up a lost item?"],
      },
      {
        slug: "recreation",
        name: "Recreation & Games",
        icon: DumbbellIcon,
        pages: ["srwc-membership", "club-sports", "asi-outdoor-adventures", "asi-games-area"],
        office: "Student Recreation and Wellness Center (SRWC)",
        questions: ["Is the rec center free for students?", "What club sports are there?", "Are there hiking trips for students?", "Where can I play video games on campus?"],
        alsoAsk: ["How do I join a club sport?", "How do I sign up for an outdoor adventure trip?"],
      },
      {
        slug: "clubs-and-organizations",
        name: "Clubs & Organizations",
        icon: UsersIcon,
        pages: ["student-organizations", "student-life-development", "fraternities-sororities", "about-asi", "engineering-student-clubs", "business-student-organizations", "arts-student-organizations", "liberal-arts-clubs", "chhs-student-organizations", "physics-astronomy-student-organizations", "liberal-studies-student-association", "pre-health-opportunities"],
        office: "Student Life & Development (clubs and organizations)",
        questions: ["How do I join a club?", "Are there fraternities and sororities?", "What is ASI?", "What clubs are there for engineering students?"],
        alsoAsk: ["What clubs are there for business students?", "Are there clubs for pre-med students?"],
      },
    ],
  },
  {
    slug: "health-and-wellness",
    name: "Health & Wellness",
    icon: HeartPulseIcon,
    subtopics: [
      {
        slug: "student-health-services",
        name: "Student Health Services",
        icon: StethoscopeIcon,
        pages: ["student-health-services", "shs-make-appointment", "shs-pharmacy", "shs-health-insurance", "immunizations"],
        office: "Student Health Services",
        questions: ["How do I make an appointment at Student Health Services?", "Does Student Health Services offer immunizations?", "Is there a pharmacy on campus?", "What services does Student Health Services offer?"],
        alsoAsk: ["What immunizations does CSULB require?", "Does Student Health Services help with health insurance?"],
      },
      {
        slug: "counseling",
        name: "Counseling & Crisis Support",
        icon: HeartHandshakeIcon,
        pages: ["caps", "caps-contact-faq", "caps-crisis-intervention", "cast-mental-health-team"],
        office: "Counseling and Psychological Services (CAPS)",
        questions: ["Is counseling free?", "How do I make a CAPS appointment?", "What is CAST?", "How many counseling sessions can I get?"],
        alsoAsk: ["Does CAPS offer group counseling?", "Where is CAPS located?"],
      },
      {
        slug: "disability-services",
        name: "Disability Services",
        icon: AccessibilityIcon,
        pages: ["bob-murphy-access-center"],
        office: "Bob Murphy Access Center (BMAC)",
        questions: ["How do I register with the Bob Murphy Access Center?", "What accommodations does BMAC offer?", "How do I get testing accommodations?", "Where is the Bob Murphy Access Center?"],
        alsoAsk: ["How do I contact BMAC?", "What does the Bob Murphy Access Center do?"],
      },
    ],
  },
  {
    slug: "support-and-community",
    name: "Support & Community",
    icon: HandHeartIcon,
    subtopics: [
      {
        slug: "basic-needs",
        name: "Basic Needs",
        icon: AppleIcon,
        pages: ["basic-needs", "basic-needs-financial", "basic-needs-housing"],
        office: "Basic Needs Program",
        questions: ["Where can I get free groceries on campus?", "Can I get an emergency grant?", "Is there emergency housing for students?", "How do I contact the Basic Needs office?"],
        alsoAsk: ["What is the Beach Pantry?", "How do I apply for a Basic Needs emergency grant?"],
      },
      {
        slug: "help-and-advocacy",
        name: "Help & Advocacy",
        icon: LifeBuoyIcon,
        pages: ["dean-of-students", "cares-team"],
        office: "Dean of Students",
        questions: ["What does the Dean of Students office do?", "What is the CARES Team?", "How do I report a concern about a student?", "How do I get help from the CARES Team?"],
        alsoAsk: ["How do I contact the CARES Team?", "How do I contact the Dean of Students?"],
      },
      {
        slug: "support-programs",
        name: "Support Programs",
        icon: HandHelpingIcon,
        pages: ["eop", "guardian-scholars", "veterans-services"],
        office: "Educational Opportunity Program (EOP)",
        questions: ["What is EOP?", "What is the Guardian Scholars program?", "How do I use my GI Bill?", "What services does Veterans Services offer?"],
        alsoAsk: ["Who is eligible for EOP?", "How do I contact Veterans Services?"],
      },
      {
        slug: "undocumented-students",
        name: "Undocumented Students",
        icon: SproutIcon,
        pages: ["dream-success-center", "beyond-borders-graduation-celebration"],
        office: "Dream Success Center",
        questions: ["Is there support for undocumented students?", "What does the Dream Success Center offer?", "What is the Beyond Borders Graduation Celebration?", "Can undocumented students get financial aid?"],
        alsoAsk: ["Where is the Dream Success Center?", "Where can I get help with the CA Dream Act?"],
      },
      {
        slug: "student-parents",
        name: "Student Parents",
        icon: BabyIcon,
        pages: ["student-parent-childcare", "student-parent-campus-resources"],
        office: null, // no matching office in lib/data/directory.json
        questions: ["Is there a child care center for student parents?", "What resources are there for student parents?", "How do I apply for campus child care?", "What support is there for pregnant students?"],
        alsoAsk: ["What is the Isabel Patterson Child Development Center?", "Is there off-campus child care help for students?"],
      },
      {
        slug: "cultural-and-identity-centers",
        name: "Cultural & Identity Centers",
        icon: GlobeIcon,
        pages: ["cultural-resource-centers", "apid-who-we-serve", "aanhpi-initiatives", "lgbtq-resource-center", "american-indian-student-organizations", "cambodian-graduation-celebration", "vietnamese-graduation-celebration", "pilipino-graduation-celebration", "pacific-islander-graduation-celebration", "nuestra-graduacion", "black-pan-african-graduation-celebration", "lavender-graduation-celebration", "mena-graduation-celebration", "american-indian-graduation-celebration"],
        office: null, // no matching office in lib/data/directory.json
        questions: ["What cultural resource centers does CSULB have?", "Is there an LGBTQ+ resource center?", "What is the Vietnamese Graduation Celebration?", "Are there American Indian student organizations?"],
        alsoAsk: ["What is the Lavender Graduation Celebration?", "Who does the APID Resource Center serve?"],
      },
    ],
  },
  {
    slug: "career",
    name: "Career",
    icon: BriefcaseIcon,
    subtopics: [
      {
        slug: "jobs-and-internships",
        name: "Jobs, Internships & Career Help",
        icon: BriefcaseIcon,
        pages: ["career-development-center", "job-internship-search"],
        office: "Career Development Center",
        questions: ["Where can I get help with my resume?", "How do I find an internship?", "How do I search for jobs as a student?", "What does the Career Development Center offer?"],
        alsoAsk: ["How do I make a career advising appointment?", "Where can I find on-campus jobs?"],
      },
    ],
  },
  {
    slug: "international-students",
    name: "International Students",
    icon: PlaneIcon,
    subtopics: [
      {
        slug: "visa-and-travel",
        name: "Visa, I-20 & Travel",
        icon: FileBadgeIcon,
        pages: ["f1-rules", "obtain-i-20", "travel-reentry"],
        office: "Center for International Education (international students)",
        questions: ["What F-1 rules do I need to follow?", "How do I get my I-20?", "What do I need to travel outside the U.S. and come back?", "How many online classes can F-1 students take?"],
        alsoAsk: ["How do I get a travel signature on my I-20?", "Do F-1 students have to enroll full-time?"],
      },
      {
        slug: "working-in-the-us",
        name: "Working in the U.S.",
        icon: BriefcaseBusinessIcon,
        pages: ["international-campus-employment", "optional-practical-training", "social-security-number"],
        office: "Center for International Education (international students)",
        questions: ["Can international students work on campus?", "What is OPT?", "How do I get a Social Security number?", "How many hours can F-1 students work on campus?"],
        alsoAsk: ["When can I apply for OPT?", "Do I need a job offer to get a Social Security number?"],
      },
      {
        slug: "advising-and-health-insurance",
        name: "Advising & Health Insurance",
        icon: UserRoundIcon,
        pages: ["international-student-advising", "international-staff-contacts", "international-health-insurance"],
        office: "Center for International Education (international students)",
        questions: ["Who are the international student advisors?", "How do I meet with an international student advisor?", "Do international students need health insurance?", "How do I contact the Center for International Education?"],
        alsoAsk: ["What health insurance do international students need?", "How do I buy international student health insurance?"],
      },
      {
        slug: "study-abroad",
        name: "Study Abroad",
        icon: GlobeIcon,
        pages: ["study-abroad"],
        office: "Center for International Education (international students)",
        questions: ["How do I study abroad?", "What study abroad programs does CSULB offer?", "Can I use financial aid to study abroad?", "When should I apply to study abroad?"],
        alsoAsk: ["How do I contact the Study Abroad office?", "Can I study abroad with a CSULB professor?"],
      },
    ],
  },
  {
    slug: "tech-and-safety",
    name: "Tech & Safety",
    icon: ShieldCheckIcon,
    subtopics: [
      {
        slug: "accounts-email-wifi",
        name: "Accounts, Email & Wi-Fi",
        icon: KeyRoundIcon,
        pages: ["beachid-password", "student-email", "eduroam-wifi", "technology-help-desk"],
        office: "Division of Information Technology (Technology Help Desk)",
        questions: ["How do I reset my BeachID password?", "How do I connect to campus Wi-Fi?", "How do I access my student email?", "What are the Technology Help Desk hours?"],
        alsoAsk: ["How do I contact the Technology Help Desk?", "What is eduroam?"],
      },
      {
        slug: "computer-labs-and-software",
        name: "Computer Labs & Software",
        icon: LaptopIcon,
        pages: ["technology-for-students", "computer-labs", "horn-center"],
        office: "Academic Technology Services (Horn Center, computer labs, software)",
        questions: ["What is the Horn Center?", "Where are the computer labs on campus?", "Can I get free software as a student?", "What are the Horn Center hours?"],
        alsoAsk: ["What technology resources are there for students?", "Where is the Horn Center?"],
      },
      {
        slug: "campus-safety",
        name: "Campus Safety",
        icon: ShieldAlertIcon,
        pages: ["university-police", "night-safety-escort", "beachalert"],
        office: "University Police",
        questions: ["How do I contact University Police?", "Is there a night safety escort?", "How do I sign up for emergency alerts?", "What is BeachALERT?"],
        alsoAsk: ["What is the University Police non-emergency number?", "How do I request a safety escort?"],
      },
      {
        slug: "title-ix",
        name: "Title IX & Reporting",
        icon: ScaleIcon,
        pages: ["title-ix"],
        office: "Office of Equity & Compliance (Title IX and civil rights)",
        questions: ["How do I report sexual harassment?", "What is Title IX?", "Can I report an incident anonymously?", "Where can I get confidential support?"],
        alsoAsk: ["What does the Office of Equity & Compliance do?", "How do I file a Title IX complaint?"],
      },
    ],
  },
];

export function findCategory(slug: string) {
  return TOPICS.find((c) => c.slug === slug);
}
export function findSubtopic(categorySlug: string, subtopicSlug: string) {
  return findCategory(categorySlug)?.subtopics.find((s) => s.slug === subtopicSlug);
}
/** Every question shown on a topic page (all are presets). */
export const TOPIC_QUESTIONS: string[] = TOPICS.flatMap((c) => c.subtopics.flatMap((s) => [...s.questions, ...s.alsoAsk]));
