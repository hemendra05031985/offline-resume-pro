window.APP_DATA = (function () {
  const DEFAULT_DECLARATION =
    "I hereby declare that all the information furnished above is true, complete, and correct to the best of my knowledge and belief.";

  function todayFormatted() {
    const d = new Date();
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dd = String(d.getDate()).padStart(2, "0");
    return `${dd} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  const ACCENTS = [
    { label: "Oxford Navy", hex: "#1B365D" },
    { label: "Deep Teal", hex: "#0F5C6E" },
    { label: "Executive Slate", hex: "#2B3A4A" },
    { label: "Burgundy", hex: "#6B1D2F" },
    { label: "Forest Green", hex: "#1B4D3E" },
    { label: "Classic Black", hex: "#1F242B" }
  ];

  const TEMPLATES = [
    { id: "academicExecutive", name: "Academic Executive", subtitle: "Shaded serif header, passport photo right", bestFor: "School Principal, Vice Principal, Dean", accent: "#1B365D" },
    { id: "classicFormal", name: "Classic Formal", subtitle: "Traditional bordered CV with qualification table", bestFor: "Schools, Govt & Administration", accent: "#1F242B" },
    { id: "modernCorporate", name: "Modern Corporate", subtitle: "Top accent bar, summary strip & skill pills", bestFor: "MNC Manager, Senior Lead", accent: "#0F5C6E" },
    { id: "twoColumnSidebar", name: "Two-Column Executive", subtitle: "Dark left sidebar with photo & skills", bestFor: "MNC Leadership, IT & Operations", accent: "#1B365D" },
    { id: "minimalistLeader", name: "Minimalist Leadership", subtitle: "Clean executive typography & rules", bestFor: "Finance Manager, VP, GM", accent: "#2B3A4A" },
    { id: "educatorTable", name: "Educator & Faculty", subtitle: "Subjects/classes highlight & qualification grid", bestFor: "PGT, TGT, PRT & Montessori Teachers", accent: "#6B1D2F" },
    { id: "corporateAccent", name: "Corporate Card Header", subtitle: "Tinted executive card header & pills", bestFor: "HR Manager, Sales & BD Manager", accent: "#1B4D3E" },
    { id: "comprehensiveBio", name: "Detailed Indian CV", subtitle: "Full CV with Personal Bio-Data, Photo & Date", bestFor: "All School & Formal Applications", accent: "#1B365D" }
  ];

  const ROLES = [
    {
      id: "school_principal",
      title: "School Principal",
      shortLabel: "Principal",
      category: "school",
      badge: "Leadership • CBSE / ICSE / IB",
      recommendedTemplate: "academicExecutive",
      accentColorHex: "#1B365D",
      domainFocusHint: "CBSE / ICSE Affiliation • NEP 2020 Implementation • K-12 Academic Leadership",
      tips: [
        "Lead with total years in K-12 academic leadership, student strength managed, and board exam outcomes.",
        "Include statutory credentials (Master's + B.Ed. / M.Ed. / Ph.D.) in a clear qualification table.",
        "Highlight CBSE/ICSE affiliation compliance, NEP 2020 pedagogy, faculty mentoring, and parent governance.",
        "Keep a passport-size photo top-right and formal Declaration, Date & Place at the bottom."
      ],
      objectives: [
        "Visionary Academic Leader with 16+ years of experience in K-12 school administration, CBSE/ICSE curriculum governance, and NEP 2020 transformation. Proven record of achieving 100% Board results, mentoring 90+ educators, and fostering safe, high-performing campuses.",
        "Accomplished School Principal dedicated to elevating institutional standards through competency-based pedagogy, smart classroom integration, transparent parent partnerships, and rigorous faculty development."
      ],
      bullets: [
        "Spearheaded complete academic and administrative operations for 2,400+ students (Nursery–XII) and 95 faculty & support staff.",
        "Delivered 100% pass results in CBSE Class X & XII Board Examinations for 5 consecutive years with 44% scoring 90%+.",
        "Led NEP 2020 implementation, competency-based assessments, ATL/STEM lab rollout, and CBSE SQAA accreditation.",
        "Managed annual operating budget, faculty recruitment/appraisals, and POCSO/campus safety compliance.",
        "Conducted 120+ hours of in-house Capacity Building Programmes (CBPs) elevating classroom quality and smart-board adoption."
      ],
      skills: ["K-12 Institutional Leadership", "CBSE Affiliation & SQAA", "NEP 2020 Pedagogy", "Curriculum & Exam Cell", "Faculty Mentoring & Appraisal", "Annual Budgeting & Operations", "Parent & SMC Governance", "POCSO & Campus Safety"],
      certifications: ["CBSE Certified Principal Leadership & SQAA Mentor", "NISHTHA Secondary Leadership Programme (NCERT)"],
      achievements: ["Recipient of 'Excellence in School Leadership Award' (2024).", "Elevated Class XII Board aggregate from 78.2% to 89.4% within 3 years."],
      sample: {
        fullName: "Dr. Rajesh Kumar Verma",
        postAppliedFor: "Principal (Senior Secondary School)",
        tagline: "M.Sc., M.Ed., Ph.D. (Education) • 16+ Years K-12 Leadership",
        phone: "+91 98110 45678",
        email: "dr.rajeshverma.edu@example.com",
        cityState: "New Delhi, India",
        fullAddress: "B-42, Sector 14, Dwarka, New Delhi - 110078",
        linkedInOrWebsite: "linkedin.com/in/rajesh-verma-principal",
        experiences: [
          {
            id: "exp_p1",
            jobTitle: "Principal",
            organization: "St. Xavier Public Senior Secondary School (CBSE)",
            location: "New Delhi",
            startDate: "Apr 2020",
            endDate: "Present",
            bullets: [
              "Spearheaded complete academic and administrative operations for 2,400+ students (Nursery–XII) and 95 faculty & support staff.",
              "Delivered 100% pass results in CBSE Class X & XII Board Examinations for 5 consecutive years with 44% scoring 90%+.",
              "Led NEP 2020 implementation, competency-based assessments, ATL/STEM lab rollout, and CBSE SQAA accreditation."
            ]
          },
          {
            id: "exp_p2",
            jobTitle: "Vice Principal & Head of Academics",
            organization: "Cambridge International Academy",
            location: "Gurugram",
            startDate: "Jun 2015",
            endDate: "Mar 2020",
            bullets: [
              "Directed timetable planning, examination cell operations, and academic audit for 1,600+ students.",
              "Facilitated 60+ CBSE Capacity Building Workshops improving classroom engagement scores by 28%."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "Ph.D. in Education", institution: "Jamia Millia Islamia", boardOrUniversity: "Central University", year: "2018", scoreOrDivision: "Awarded" },
          { id: "e2", degree: "M.Ed.", institution: "Central Institute of Education", boardOrUniversity: "University of Delhi", year: "2012", scoreOrDivision: "74.6% (1st Div)" },
          { id: "e3", degree: "M.Sc. (Physics)", institution: "Hindu College", boardOrUniversity: "University of Delhi", year: "2009", scoreOrDivision: "71.2% (1st Div)" },
          { id: "e4", degree: "B.Ed.", institution: "MDU Rohtak", boardOrUniversity: "MDU", year: "2010", scoreOrDivision: "76.0% (1st Div)" }
        ],
        personalDetails: { showPersonalDetails: true, dateOfBirth: "14 August 1983", gender: "Male", nationality: "Indian", maritalStatus: "Married", languagesKnown: "English, Hindi", fatherOrSpouseName: "Shri S. P. Verma" },
        resumePlace: "New Delhi"
      }
    },
    {
      id: "vice_principal",
      title: "Vice Principal / Academic Coordinator",
      shortLabel: "Vice Principal",
      category: "school",
      badge: "Academics & Operations • School",
      recommendedTemplate: "academicExecutive",
      accentColorHex: "#1B365D",
      domainFocusHint: "Curriculum Planning • Examination Cell • Faculty Observation • Timetable Management",
      tips: [
        "Highlight coordination between Principal, HODs, faculty, and students.",
        "Mention master timetable planning, lesson audits, and CBSE/ICSE Exam Cell accuracy."
      ],
      objectives: [
        "Dynamic Vice Principal & Academic Coordinator with 11+ years of teaching and school supervision experience. Skilled in curriculum structuring, exam cell governance, teacher mentoring, and disciplined learning environments."
      ],
      bullets: [
        "Coordinated master timetable, substitution schedules, and lesson plan audits for 45+ teachers across Middle & Senior wings.",
        "Managed Internal Assessments, Pre-Boards, and CBSE LOC/practical documentation with zero errors.",
        "Observed 150+ classroom lessons annually, delivering actionable pedagogical coaching."
      ],
      skills: ["Academic Coordination", "Timetable & Substitution", "CBSE Examination Cell", "Classroom Observation", "Student Discipline & House System", "ERP & Gradebook Admin"],
      certifications: ["CBSE Academic Leadership & Assessment Workshop"],
      achievements: ["Reduced exam result processing turnaround by 40% via standardized digital mark-sheets."],
      sample: {
        fullName: "Meenakshi Iyer",
        postAppliedFor: "Vice Principal / Academic Coordinator",
        tagline: "M.A. (English), M.Ed., CTET Qualified • 11+ Years Experience",
        phone: "+91 98204 33219",
        email: "meenakshi.iyer.edu@example.com",
        cityState: "Pune, Maharashtra",
        fullAddress: "Flat 304, Rosewood Residency, Kothrud, Pune - 411038",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_vp1",
            jobTitle: "Academic Coordinator (Classes VI–XII)",
            organization: "Bharati Vidya Mandir Senior Secondary School",
            location: "Pune",
            startDate: "Apr 2019",
            endDate: "Present",
            bullets: [
              "Managed academic calendar, master timetable, and syllabus pacing for 1,350 students and 48 teachers.",
              "Chaired School Examination Cell overseeing CBSE registration, practicals, and diagnostic remedial classes."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "M.Ed.", institution: "SPPU Pune", boardOrUniversity: "Pune University", year: "2016", scoreOrDivision: "73.5% (1st Div)" },
          { id: "e2", degree: "M.A. (English)", institution: "Fergusson College", boardOrUniversity: "Pune University", year: "2013", scoreOrDivision: "69.8% (1st Div)" },
          { id: "e3", degree: "B.Ed.", institution: "Tilak College of Education", boardOrUniversity: "Pune University", year: "2014", scoreOrDivision: "75.2% (1st Div)" }
        ],
        personalDetails: { showPersonalDetails: true, dateOfBirth: "22 November 1989", gender: "Female", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi, Marathi, Tamil", fatherOrSpouseName: "" },
        resumePlace: "Pune"
      }
    },
    {
      id: "school_teacher_pgt",
      title: "PGT / TGT Teacher",
      shortLabel: "PGT / TGT Teacher",
      category: "school",
      badge: "Teaching • Classes VI–XII",
      recommendedTemplate: "educatorTable",
      accentColorHex: "#6B1D2F",
      domainFocusHint: "Subjects: Mathematics / Science / English • Classes VI–XII • B.Ed. & CTET",
      tips: [
        "State your exact teaching post (PGT/TGT), subjects, and classes taught right below your name.",
        "Highlight B.Ed., CTET/STET qualification, and actual board pass percentages."
      ],
      objectives: [
        "Passionate and CTET-qualified PGT Educator with 7+ years teaching Classes IX–XII (CBSE). Skilled in visual/experiential pedagogy, board exam preparation, and delivering consistent 100% pass results."
      ],
      bullets: [
        "Delivered engaging instruction for Classes IX–XII (CBSE) across batches of 40+ students with 100% board pass rate.",
        "Designed lesson plans, worksheets, and competency-based question banks aligned with NCERT guidelines.",
        "Conducted diagnostic remedial classes improving struggling learners' scores by an average of 22%."
      ],
      skills: ["CBSE / NCERT Mastery", "Lesson Planning", "Smart Board & EdTech", "Competency-Based Assessment", "Remedial & Olympiad Prep", "Classroom Management"],
      certifications: ["CTET Paper II Qualified", "CBSE Competency-Based Education Workshop"],
      achievements: ["100% Class XII Board pass rate with 18 students scoring 95+ in Mathematics (2024)."],
      sample: {
        fullName: "Sandeep Kumar Mishra",
        postAppliedFor: "PGT Mathematics (Classes XI–XII)",
        tagline: "M.Sc. (Mathematics), B.Ed., CTET Qualified • 7+ Yrs Teaching",
        phone: "+91 97165 88412",
        email: "sandeep.mishra.math@example.com",
        cityState: "Lucknow, Uttar Pradesh",
        fullAddress: "18/214, Gomti Nagar Extension, Lucknow - 226010",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_t1",
            jobTitle: "PGT Mathematics",
            organization: "City International Public School (CBSE)",
            location: "Lucknow",
            startDate: "Jul 2020",
            endDate: "Present",
            bullets: [
              "Taught Mathematics to Classes XI–XII achieving 100% pass rate and 18 students scoring 95+.",
              "Prepared competency question banks, sample paper drills, and remedial coaching modules."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "M.Sc. (Mathematics)", institution: "University of Lucknow", boardOrUniversity: "Lucknow Univ.", year: "2016", scoreOrDivision: "74.5% (1st Div)" },
          { id: "e2", degree: "B.Ed.", institution: "Isabella Thoburn College", boardOrUniversity: "Lucknow Univ.", year: "2018", scoreOrDivision: "78.2% (1st Div)" }
        ],
        personalDetails: { showPersonalDetails: true, dateOfBirth: "09 March 1993", gender: "Male", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi", fatherOrSpouseName: "" },
        resumePlace: "Lucknow"
      }
    },
    {
      id: "school_teacher_prt",
      title: "PRT / Primary & Montessori Teacher",
      shortLabel: "PRT / Primary",
      category: "school",
      badge: "Foundational Stage • Nursery–V",
      recommendedTemplate: "educatorTable",
      accentColorHex: "#6B1D2F",
      domainFocusHint: "Foundational Literacy & Numeracy • Phonics • Montessori / Play-Way • Classes I–V",
      tips: [
        "Highlight D.El.Ed. / NTT / B.Ed. and CTET Paper I credentials.",
        "Showcase phonics, storytelling, teaching aids (TLM), and child safety attentiveness."
      ],
      objectives: [
        "Warm, creative, and CTET-qualified Primary Teacher (PRT) with 5+ years nurturing Classes I–V through activity-based learning, phonics, and Foundational Literacy & Numeracy (FLN) strategies."
      ],
      bullets: [
        "Taught English, EVS, and Mathematics for Classes I–IV using storytelling, flashcards, and hands-on activity kits.",
        "Implemented Jolly Phonics and reading corners improving early reading fluency across mixed-ability learners.",
        "Maintained joyful classroom bulletin boards, portfolios, and warm parent communication."
      ],
      skills: ["Foundational Literacy (FLN)", "Jolly Phonics & Storytelling", "Activity-Based Pedagogy", "Low-Cost Teaching Aids (TLM)", "Child Safety & Care", "Cultural Events"],
      certifications: ["CTET Paper I Qualified", "Diploma in Montessori / ECCE Pedagogy"],
      achievements: ["Created reusable 'Joyful Reading Corner' adopted across all 6 primary sections."],
      sample: {
        fullName: "Pooja Nair",
        postAppliedFor: "Primary Teacher (PRT — Classes I–V)",
        tagline: "B.A., B.Ed., NTT, CTET Paper I Qualified • 5+ Yrs Experience",
        phone: "+91 98451 62094",
        email: "pooja.nair.prt@example.com",
        cityState: "Bengaluru, Karnataka",
        fullAddress: "",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_prt1",
            jobTitle: "Primary Teacher (PRT)",
            organization: "National Public Academy",
            location: "Bengaluru",
            startDate: "Jun 2021",
            endDate: "Present",
            bullets: [
              "Handled English, EVS, and Mathematics for Classes II & III using play-way kits and smart-board stories.",
              "Conducted daily phonics drills and reading circles improving comprehension scores."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "B.Ed. (Elementary)", institution: "RV Teachers College", boardOrUniversity: "BCU Bengaluru", year: "2020", scoreOrDivision: "79.4% (Distinction)" },
          { id: "e2", degree: "B.A. (English & Psych)", institution: "Mount Carmel College", boardOrUniversity: "Bengaluru Univ.", year: "2018", scoreOrDivision: "74.0% (1st Class)" }
        ],
        personalDetails: { showPersonalDetails: true, dateOfBirth: "17 May 1997", gender: "Female", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi, Malayalam, Kannada", fatherOrSpouseName: "" },
        resumePlace: "Bengaluru"
      }
    },
    {
      id: "school_admin",
      title: "School Administrator / Bursar",
      shortLabel: "School Admin",
      category: "school",
      badge: "Operations & Estate • School",
      recommendedTemplate: "classicFormal",
      accentColorHex: "#1F242B",
      domainFocusHint: "Campus Operations • Transport & Security • Vendor Billing • Statutory Compliance",
      tips: [
        "Focus on campus facilities, school bus fleet safety, vendor procurement, fee office & PF/ESIC records.",
        "Highlight Fire NOC, Building Safety, and CBSE inspection readiness."
      ],
      objectives: [
        "Detail-oriented School Administrator with 9+ years overseeing campus facilities, transport fleet safety, vendor procurement, fee office operations, and statutory school compliance."
      ],
      bullets: [
        "Directed campus maintenance, 24 school buses (GPS/CCTV/RTO compliance), and 35 support/security staff.",
        "Negotiated annual stationery, uniform, and AMC vendor contracts yielding 14% annual cost savings.",
        "Maintained Fire NOC, Building Safety, PF, ESIC, and CBSE affiliation inspection registers."
      ],
      skills: ["Campus & Estate Admin", "School Transport Safety", "Procurement & Vendor AMCs", "Fee & Payroll Admin", "Fire / Safety NOCs", "School ERP & Tally"],
      certifications: ["Campus Safety & Fire Compliance Training", "Tally Prime & Payroll Compliance"],
      achievements: ["Zero transport safety incidents across 24 buses over 5 academic sessions."],
      sample: {
        fullName: "Vikram Singh Chauhan",
        postAppliedFor: "School Administrator / Estate Manager",
        tagline: "MBA (Operations), B.Com. • 9+ Years School Administration",
        phone: "+91 98182 77341",
        email: "vikram.chauhan.admin@example.com",
        cityState: "Jaipur, Rajasthan",
        fullAddress: "",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_sa1",
            jobTitle: "Administrative Officer",
            organization: "Royal Heritage Senior Secondary School",
            location: "Jaipur",
            startDate: "May 2019",
            endDate: "Present",
            bullets: [
              "Directed campus maintenance, 24 school buses (GPS/CCTV & RTO norms), and 35 support personnel.",
              "Maintained statutory registers (PF, ESIC, Fire NOC, Building Safety) for CBSE affiliation inspections."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "MBA (Operations)", institution: "University of Rajasthan", boardOrUniversity: "Jaipur", year: "2016", scoreOrDivision: "68.4% (1st Div)" },
          { id: "e2", degree: "B.Com.", institution: "Commerce College", boardOrUniversity: "Univ. of Rajasthan", year: "2014", scoreOrDivision: "65.0% (1st Div)" }
        ],
        personalDetails: { showPersonalDetails: true, dateOfBirth: "04 January 1992", gender: "Male", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi", fatherOrSpouseName: "" },
        resumePlace: "Jaipur"
      }
    },
    {
      id: "school_counselor",
      title: "School Counselor / Career Mentor",
      shortLabel: "Counselor",
      category: "school",
      badge: "Student Wellness • CBSE",
      recommendedTemplate: "classicFormal",
      accentColorHex: "#0F5C6E",
      domainFocusHint: "Adolescent Counseling • Career Guidance • Inclusive Education (IEP) • Life Skills",
      tips: [
        "Emphasize M.A. Psychology + PG Diploma in Guidance & Counseling (NCERT).",
        "Mention IEPs, career stream selection for Classes X & XII, and anti-bullying/life-skills workshops."
      ],
      objectives: [
        "Compassionate School Counselor with M.A. Counseling Psychology and NCERT Guidance Diploma, experienced in K-12 emotional wellness, career stream counseling, IEPs, and parent mediation."
      ],
      bullets: [
        "Managed student wellness cell catering to 1,500+ students across Primary to Senior Secondary grades.",
        "Conducted career aptitude testing and 1-on-1 stream selection sessions for Class X & XII families.",
        "Prepared Individualized Education Plans (IEPs) with faculty for learners needing academic support."
      ],
      skills: ["Adolescent Counseling", "Career & Stream Guidance", "IEP & Inclusive Education", "Life Skills Workshops", "Psychometric Testing", "Parent Consultation"],
      certifications: ["PG Diploma in Guidance & Counseling (NCERT)"],
      achievements: ["Designed 'Exam Stress-Buster' series adopted across 1,100 Senior Wing students."],
      sample: {
        fullName: "Rituja Kulkarni",
        postAppliedFor: "School Counselor & Wellness Coordinator",
        tagline: "M.A. (Psychology), PGDGC (NCERT) • 6+ Years Experience",
        phone: "+91 98230 51209",
        email: "rituja.counselor@example.com",
        cityState: "Nagpur, Maharashtra",
        fullAddress: "",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_sc1",
            jobTitle: "School Counselor",
            organization: "Centre Point Public School",
            location: "Nagpur",
            startDate: "Jul 2020",
            endDate: "Present",
            bullets: [
              "Managed student wellness cell catering to 1,500+ students across Primary to Senior grades.",
              "Conducted career aptitude testing and stream selection counseling for Class X & XII families."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "PGDGC", institution: "NCERT Regional Institute", boardOrUniversity: "NCERT", year: "2019", scoreOrDivision: "76.0% (Distinction)" },
          { id: "e2", degree: "M.A. (Psychology)", institution: "RTMNU", boardOrUniversity: "Nagpur Univ.", year: "2018", scoreOrDivision: "72.4% (1st Div)" }
        ],
        personalDetails: { showPersonalDetails: true, dateOfBirth: "11 October 1995", gender: "Female", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi, Marathi", fatherOrSpouseName: "" },
        resumePlace: "Nagpur"
      }
    },
    {
      id: "mnc_operations_manager",
      title: "Operations / General Manager (MNC)",
      shortLabel: "MNC Manager",
      category: "mnc",
      badge: "Leadership • MNC / Enterprise",
      recommendedTemplate: "modernCorporate",
      accentColorHex: "#0F5C6E",
      domainFocusHint: "P&L Ownership • Cross-Functional Operations • SLA / KPI Governance • Lean Six Sigma",
      tips: [
        "Quantify business impact: revenue/cost savings (₹/$/%), SLA adherence, FTE headcount, and multi-site scope.",
        "Lead with a crisp 3–4 line Executive Summary highlighting scale and Six Sigma transformations.",
        "Toggle Photo or Declaration on/off as preferred; Date & Place align cleanly at the bottom."
      ],
      objectives: [
        "Results-driven Operations Manager with 11+ years in Fortune 500 MNC environments leading cross-functional teams of 120+, ₹32 Cr P&L ownership, SLA excellence (99.4%), and Lean Six Sigma automation saving ₹4.2 Cr annually."
      ],
      bullets: [
        "Led end-to-end service operations for 120+ FTEs supporting North America & EMEA enterprise accounts with 99.4% SLA adherence.",
        "Drove Lean Six Sigma workflow redesign & RPA automation cutting turnaround time by 34% and yielding ₹4.2 Cr annual savings.",
        "Owned ₹32 Cr annual operating P&L, quarterly forecasting, executive QBRs, and ISO/SOC2 audit compliance.",
        "Reduced annual team attrition from 21% to 10.5% through structured OKRs and leadership mentoring."
      ],
      skills: ["P&L & Capacity Planning", "Lean Six Sigma Black Belt", "SLA / KPI & OKR Governance", "Executive QBR Reporting", "Process Automation & Power BI", "Vendor Management", "ISO 27001 / Risk Controls"],
      certifications: ["Lean Six Sigma Black Belt", "ITIL 4 Managing Professional"],
      achievements: ["Winner of Global Operational Excellence Award (2024) across 18 delivery centers.", "Scaled newly transitioned European hub from 15 to 65 FTEs in 5 months."],
      sample: {
        fullName: "Ananya Deshmukh",
        postAppliedFor: "Senior Manager — Enterprise Operations",
        tagline: "MBA (Operations), Lean Six Sigma Black Belt • 11+ Yrs MNC",
        phone: "+91 99001 74520",
        email: "ananya.deshmukh.ops@example.com",
        cityState: "Bengaluru, Karnataka",
        fullAddress: "",
        linkedInOrWebsite: "linkedin.com/in/ananya-deshmukh-ops",
        experiences: [
          {
            id: "exp_m1",
            jobTitle: "Operations Manager",
            organization: "Accenture Global Services Pvt. Ltd.",
            location: "Bengaluru",
            startDate: "Mar 2021",
            endDate: "Present",
            bullets: [
              "Led end-to-end service operations for 120+ FTEs supporting North America & EMEA accounts with 99.4% SLA adherence.",
              "Drove Lean Six Sigma workflow redesign & RPA automation cutting turnaround time by 34% and yielding ₹4.2 Cr annual savings.",
              "Owned ₹32 Cr P&L, workforce forecasting, monthly QBRs with C-suite clients, and ISO/SOC2 compliance."
            ]
          },
          {
            id: "exp_m2",
            jobTitle: "Assistant Manager — Service Delivery",
            organization: "Capgemini Technology Services",
            location: "Mumbai",
            startDate: "Jul 2016",
            endDate: "Feb 2021",
            bullets: [
              "Managed a 45-member operations team across Order-to-Cash & Enterprise Support streams achieving 95% CSAT."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "MBA (Operations & Supply Chain)", institution: "SIOM Nashik", boardOrUniversity: "SIU Pune", year: "2015", scoreOrDivision: "3.6 / 4.0 CGPA" },
          { id: "e2", degree: "B.E. (Industrial Engg.)", institution: "RV College of Engineering", boardOrUniversity: "VTU Belagavi", year: "2013", scoreOrDivision: "78.5% (FCD)" }
        ],
        personalDetails: { showPersonalDetails: false, dateOfBirth: "", gender: "", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi, Marathi", fatherOrSpouseName: "" },
        resumePlace: "Bengaluru"
      }
    },
    {
      id: "mnc_project_manager",
      title: "Project / Program Manager (MNC)",
      shortLabel: "Project Manager",
      category: "mnc",
      badge: "PMP / Agile • MNC",
      recommendedTemplate: "twoColumnSidebar",
      accentColorHex: "#1B365D",
      domainFocusHint: "Agile & Waterfall Delivery • Roadmap & Risk Governance • Budget Control",
      tips: [
        "Highlight PMP / PRINCE2 / CSM certifications, multi-million dollar budgets, and distributed team sizes.",
        "Two-Column Executive layout highlights delivery tools (Jira, MS Project, Agile, Cloud) cleanly."
      ],
      objectives: [
        "PMP & CSM-certified Project Manager with 9+ years delivering enterprise digital transformation and cloud programs across global squads on time and within $4.5M budgets."
      ],
      bullets: [
        "Orchestrated core enterprise transformation program ($4.5M budget, 38-member team) achieving zero critical go-live defects.",
        "Established Agile ceremonies, RAID logs in Jira, milestone billing, and weekly C-level Steering Committee reporting.",
        "Prevented ₹65L cost overrun via proactive dependency tracking and vendor escalation control."
      ],
      skills: ["Program & Sprint Governance", "PMP / Agile / SAFe", "Budget & Resource Forecasting", "Jira / MS Project / Power BI", "RAID & Stakeholder Control"],
      certifications: ["Project Management Professional (PMP)", "Certified ScrumMaster (CSM)"],
      achievements: ["96% on-time milestone delivery rate across 3 consecutive annual enterprise releases."],
      sample: {
        fullName: "Rohan Malhotra",
        postAppliedFor: "Senior Project Manager (Enterprise Delivery)",
        tagline: "PMP, CSM, B.Tech • 9+ Years Global Program Delivery",
        phone: "+91 98103 65490",
        email: "rohan.malhotra.pm@example.com",
        cityState: "Gurugram, Haryana",
        fullAddress: "",
        linkedInOrWebsite: "linkedin.com/in/rohan-malhotra-pmp",
        experiences: [
          {
            id: "exp_pm1",
            jobTitle: "Project Manager",
            organization: "Infosys FinTech Delivery Unit",
            location: "Gurugram",
            startDate: "Jan 2021",
            endDate: "Present",
            bullets: [
              "Orchestrated core banking modernization program ($4.5M budget, 38-member team) with zero critical defects.",
              "Established Agile ceremonies, dependency tracking in Jira, and weekly Steering Committee reporting."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "PGDM (IT & Project Mgmt)", institution: "IMT Ghaziabad", boardOrUniversity: "AICTE", year: "2016", scoreOrDivision: "3.5 / 4.0 CGPA" },
          { id: "e2", degree: "B.Tech (CSE)", institution: "NIT Kurukshetra", boardOrUniversity: "NIT", year: "2014", scoreOrDivision: "8.1 CGPA" }
        ],
        personalDetails: { showPersonalDetails: false, dateOfBirth: "", gender: "", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi", fatherOrSpouseName: "" },
        resumePlace: "Gurugram"
      }
    },
    {
      id: "mnc_hr_manager",
      title: "HR Manager / Talent Lead",
      shortLabel: "HR Manager",
      category: "mnc",
      badge: "People & Compliance • MNC",
      recommendedTemplate: "corporateAccent",
      accentColorHex: "#1B4D3E",
      domainFocusHint: "HRBP Partnering • Talent Acquisition • PMS Appraisals • Labor & POSH Compliance",
      tips: [
        "Pair people metrics (hiring TAT, attrition drop, eNPS) with statutory governance (PF, ESIC, POSH, Gratuity).",
        "Mention HRIS platforms like Workday, Darwinbox, or SAP SuccessFactors."
      ],
      objectives: [
        "Strategic HR Business Partner & Manager with 8+ years driving talent acquisition, appraisal cycles, employee retention, and Indian labor compliance across 650+ employee MNC centers."
      ],
      bullets: [
        "Managed end-to-end HR lifecycle for 650+ employees across Engineering and Operations units.",
        "Led annual bell-curve appraisals, merit increments, and leadership succession planning.",
        "Reduced hiring turnaround time by 30% while ensuring 100% PF/ESIC/POSH statutory compliance."
      ],
      skills: ["HRBP & Workforce Planning", "Talent Acquisition & ATS", "PMS & Compensation", "Labor Laws (PF/ESIC/POSH)", "Darwinbox / Workday HRIS"],
      certifications: ["SHRM-CP Certified", "POSH Internal Committee Certified"],
      achievements: ["Closed 140+ specialized hires within 32-day average TAT and boosted eNPS by 18 points."],
      sample: {
        fullName: "Neha Kapoor",
        postAppliedFor: "Manager — Human Resources (HRBP)",
        tagline: "MBA (HR), SHRM-CP • 8+ Years MNC People Operations",
        phone: "+91 98112 90834",
        email: "neha.kapoor.hr@example.com",
        cityState: "Noida, Uttar Pradesh",
        fullAddress: "",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_hr1",
            jobTitle: "HR Manager (HRBP)",
            organization: "HCL Enterprise Digital Solutions",
            location: "Noida",
            startDate: "Aug 2020",
            endDate: "Present",
            bullets: [
              "Managed end-to-end HR lifecycle for 650+ employees across Engineering and Operations units.",
              "Led annual bell-curve appraisals, merit increments, and Darwinbox HRIS workflows."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "MBA (Human Resource Mgmt)", institution: "Symbiosis SCMHRD", boardOrUniversity: "SIU Pune", year: "2017", scoreOrDivision: "3.55 / 4.0 GPA" }
        ],
        personalDetails: { showPersonalDetails: false, dateOfBirth: "", gender: "", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi", fatherOrSpouseName: "" },
        resumePlace: "Noida"
      }
    },
    {
      id: "mnc_sales_manager",
      title: "Sales & BD Manager (MNC)",
      shortLabel: "Sales Manager",
      category: "mnc",
      badge: "Revenue & Growth • B2B",
      recommendedTemplate: "corporateAccent",
      accentColorHex: "#1B4D3E",
      domainFocusHint: "Enterprise B2B Sales • Key Accounts • Territory Quota • Salesforce CRM",
      tips: [
        "Lead with quota attainment %, ARR/deal sizes closed, and marquee enterprise accounts won.",
        "Highlight team quota mentoring and CRM forecasting discipline."
      ],
      objectives: [
        "Target-driven B2B Sales & Business Development Manager with 8+ years consistently exceeding ₹25 Cr+ annual revenue quotas across enterprise accounts, channel networks, and Salesforce pipeline governance."
      ],
      bullets: [
        "Owned ₹28 Cr regional revenue quota delivering 118% achievement across BFSI and Manufacturing accounts.",
        "Acquired 24 marquee B2B logos and expanded existing key-account wallet share by 38% YoY.",
        "Mentored 12 Account Executives on MEDDIC deal qualification and closed multi-year ₹6.5 Cr enterprise contract."
      ],
      skills: ["Enterprise B2B Sales", "Key Account Retention", "Salesforce CRM & Forecasting", "RFP & Commercial Negotiation", "Team Quota Coaching"],
      certifications: ["MEDDIC Enterprise Sales Certified"],
      achievements: ["President's Club / Top Revenue Performer — West Zone (2023 & 2024)."],
      sample: {
        fullName: "Siddharth Menon",
        postAppliedFor: "Regional Sales & Business Development Manager",
        tagline: "MBA (Marketing), B.Tech • 8+ Yrs Enterprise B2B Growth",
        phone: "+91 98207 44180",
        email: "siddharth.menon.bd@example.com",
        cityState: "Mumbai, Maharashtra",
        fullAddress: "",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_sm1",
            jobTitle: "Regional Sales Manager",
            organization: "Schneider Enterprise Solutions India",
            location: "Mumbai",
            startDate: "Feb 2021",
            endDate: "Present",
            bullets: [
              "Owned ₹28 Cr regional revenue quota delivering 118% achievement in FY24 across BFSI and Manufacturing clients.",
              "Mentored 12 Account Executives, enforced Salesforce hygiene, and closed ₹6.5 Cr enterprise contract."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "MBA (Marketing)", institution: "NMIMS Mumbai", boardOrUniversity: "NMIMS", year: "2017", scoreOrDivision: "3.4 / 4.0 GPA" }
        ],
        personalDetails: { showPersonalDetails: false, dateOfBirth: "", gender: "", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Hindi, Malayalam", fatherOrSpouseName: "" },
        resumePlace: "Mumbai"
      }
    },
    {
      id: "mnc_finance_manager",
      title: "Finance & Accounts Manager",
      shortLabel: "Finance Manager",
      category: "mnc",
      badge: "CA / MBA Finance • MNC",
      recommendedTemplate: "minimalistLeader",
      accentColorHex: "#2B3A4A",
      domainFocusHint: "Ind AS / IFRS Reporting • FP&A & MIS • GST/Tax Audits • SAP FICO",
      tips: [
        "Lead with CA / CMA / MBA Finance credentials and monthly close speed (e.g. T+4 days).",
        "Mention Big-4 statutory audits, GST/TDS compliance, and ERP controls."
      ],
      objectives: [
        "Chartered Accountant & Finance Manager with 8+ years in MNC financial controllership, Ind AS/IFRS closing, FP&A budgeting, GST/direct tax compliance, and SAP FICO automation."
      ],
      bullets: [
        "Managed T+4 monthly financial close, Ind AS/IFRS reporting, and Big-4 statutory audit with zero observations.",
        "Prepared board-level MIS, variance analysis, and ₹180 Cr annual OPEX/CAPEX operating budgets.",
        "Handled GST reconciliations, TDS/transfer pricing filings, and treasury cash-flow controls."
      ],
      skills: ["Ind AS & IFRS Reporting", "FP&A, Budgeting & MIS", "GST & Direct Tax Compliance", "SAP FICO & Power Query", "Big-4 Statutory Audits"],
      certifications: ["Chartered Accountant (ICAI)", "SAP S/4HANA Finance Certified"],
      achievements: ["Automated monthly MIS consolidation cutting book close timeline from 9 days to 4 days."],
      sample: {
        fullName: "CA Arjun Krishnan",
        postAppliedFor: "Manager — Finance & Accounts",
        tagline: "Chartered Accountant (ICAI), B.Com (Hons.) • 8+ Yrs MNC",
        phone: "+91 98402 19573",
        email: "ca.arjun.krishnan@example.com",
        cityState: "Chennai, Tamil Nadu",
        fullAddress: "",
        linkedInOrWebsite: "",
        experiences: [
          {
            id: "exp_fm1",
            jobTitle: "Finance Manager",
            organization: "Bosch Global Software Technologies",
            location: "Chennai",
            startDate: "Apr 2021",
            endDate: "Present",
            bullets: [
              "Led T+4 monthly financial close, Ind AS/IFRS reporting, and Big-4 statutory audit completion.",
              "Managed ₹180 Cr departmental OPEX/CAPEX budgets and GST/TDS compliance."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "Chartered Accountant (CA)", institution: "ICAI", boardOrUniversity: "ICAI", year: "2017", scoreOrDivision: "Cleared Both Groups" },
          { id: "e2", degree: "B.Com. (Hons.)", institution: "Loyola College", boardOrUniversity: "Univ. of Madras", year: "2014", scoreOrDivision: "82.1% (1st Class)" }
        ],
        personalDetails: { showPersonalDetails: false, dateOfBirth: "", gender: "", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Tamil, Hindi", fatherOrSpouseName: "" },
        resumePlace: "Chennai"
      }
    },
    {
      id: "mnc_software_lead",
      title: "Software Engineer / Tech Lead",
      shortLabel: "Tech Lead / SDE",
      category: "mnc",
      badge: "Engineering • Cloud & Full-Stack",
      recommendedTemplate: "twoColumnSidebar",
      accentColorHex: "#1B365D",
      domainFocusHint: "Cloud Microservices • Kotlin / TypeScript / Go • AWS & Kubernetes • 99.95% SLA",
      tips: [
        "Group tech stack clearly (Languages, Cloud/DevOps, Databases).",
        "Pair every bullet with measurable throughput, latency, or infrastructure cost impact."
      ],
      objectives: [
        "Senior Software Engineer & Technical Lead with 7+ years designing high-throughput distributed services, cloud-native APIs (AWS/GCP), and scalable mobile/web platforms."
      ],
      bullets: [
        "Architected event-driven microservices handling 45K req/min with 99.95% uptime and 42% lower p95 latency.",
        "Mentored 8 engineers via architecture RFCs, code reviews, and CI/CD test automation reducing incidents by 46%.",
        "Optimized SQL queries and Redis caching layers cutting cloud compute costs by 28%."
      ],
      skills: ["Kotlin / Java / TypeScript / Go", "Spring Boot / Node.js / Flutter", "AWS / Kubernetes / Docker", "PostgreSQL / Redis / Kafka", "System Design & CI/CD"],
      certifications: ["AWS Certified Solutions Architect"],
      achievements: ["Engineered zero-downtime payment ledger migration processing ₹500 Cr monthly volume."],
      sample: {
        fullName: "Karthikeya Rao",
        postAppliedFor: "Senior Software Engineer / Technical Lead",
        tagline: "B.Tech (CSE) • Distributed Systems & Cloud Architecture",
        phone: "+91 99804 51122",
        email: "karthikeya.rao.dev@example.com",
        cityState: "Hyderabad, Telangana",
        fullAddress: "",
        linkedInOrWebsite: "github.com/karthik-rao • linkedin.com/in/karthik-rao",
        experiences: [
          {
            id: "exp_se1",
            jobTitle: "Technical Lead",
            organization: "Microsoft India R&D / Enterprise Cloud Unit",
            location: "Hyderabad",
            startDate: "May 2022",
            endDate: "Present",
            bullets: [
              "Designed high-availability API gateway & event pipeline processing 45K requests/min at 99.95% SLA.",
              "Mentored 8 SDEs, standardized integration testing, and reduced production incidents by 46%."
            ]
          }
        ],
        education: [
          { id: "e1", degree: "B.Tech (CSE)", institution: "IIIT Hyderabad", boardOrUniversity: "IIIT-H", year: "2018", scoreOrDivision: "8.6 / 10 CGPA" }
        ],
        personalDetails: { showPersonalDetails: false, dateOfBirth: "", gender: "", nationality: "Indian", maritalStatus: "", languagesKnown: "English, Telugu, Hindi", fatherOrSpouseName: "" },
        resumePlace: "Hyderabad"
      }
    }
  ];

  function createGuidedStarter(role, overrideTemplate) {
    const templateStyle = overrideTemplate || role.recommendedTemplate;
    return {
      id: "resume_" + Date.now(),
      profileTitle: role.title + " - Draft",
      rolePresetId: role.id,
      templateStyle: templateStyle,
      accentColorHex: role.accentColorHex,
      fullName: "",
      postAppliedFor: role.title,
      tagline: "",
      phone: "",
      email: "",
      cityState: "",
      fullAddress: "",
      linkedInOrWebsite: "",
      photoBase64: null,
      showPhoto: true,
      photoShape: "rectangle",
      subjectsOrDomainFocus: role.domainFocusHint,
      careerObjective: role.objectives[0],
      experiences: [
        {
          id: "exp_1",
          jobTitle: role.title,
          organization: role.category === "school" ? "Name of School / Institution" : "Name of Company / MNC",
          location: "City",
          startDate: "Apr 2021",
          endDate: "Present",
          bullets: role.bullets.slice(0, 3)
        }
      ],
      education: [
        {
          id: "edu_1",
          degree: role.category === "school" ? "M.Ed. / Master's Degree" : "MBA / Master's Degree",
          institution: "College / University Name",
          boardOrUniversity: "University Name",
          year: "2016",
          scoreOrDivision: "First Division"
        },
        {
          id: "edu_2",
          degree: role.category === "school" ? "B.Ed. / Bachelor's Degree" : "Bachelor's Degree",
          institution: "College Name",
          boardOrUniversity: "University Name",
          year: "2014",
          scoreOrDivision: "First Class"
        }
      ],
      skills: role.skills.slice(),
      achievements: role.achievements.slice(),
      certifications: role.certifications.slice(),
      personalDetails: {
        showPersonalDetails: role.category === "school",
        dateOfBirth: "",
        gender: "",
        nationality: "Indian",
        maritalStatus: "",
        languagesKnown: "English, Hindi",
        fatherOrSpouseName: ""
      },
      showDeclaration: true,
      declarationText: DEFAULT_DECLARATION,
      showDateAndPlace: true,
      resumeDate: todayFormatted(),
      resumePlace: "",
      signatureName: "",
      signatureBase64: null,
      updatedAtIso: new Date().toISOString()
    };
  }

  function createFullSample(role, overrideTemplate) {
    const s = role.sample;
    return {
      id: "resume_" + Date.now(),
      profileTitle: "Sample - " + role.shortLabel,
      rolePresetId: role.id,
      templateStyle: overrideTemplate || role.recommendedTemplate,
      accentColorHex: role.accentColorHex,
      fullName: s.fullName,
      postAppliedFor: s.postAppliedFor,
      tagline: s.tagline,
      phone: s.phone,
      email: s.email,
      cityState: s.cityState,
      fullAddress: s.fullAddress,
      linkedInOrWebsite: s.linkedInOrWebsite,
      photoBase64: null,
      showPhoto: true,
      photoShape: role.recommendedTemplate === "twoColumnSidebar" ? "circle" : (role.category === "mnc" ? "rounded" : "rectangle"),
      subjectsOrDomainFocus: role.domainFocusHint,
      careerObjective: role.objectives[0],
      experiences: JSON.parse(JSON.stringify(s.experiences)),
      education: JSON.parse(JSON.stringify(s.education)),
      skills: role.skills.slice(),
      achievements: role.achievements.slice(),
      certifications: role.certifications.slice(),
      personalDetails: JSON.parse(JSON.stringify(s.personalDetails)),
      showDeclaration: true,
      declarationText: DEFAULT_DECLARATION,
      showDateAndPlace: true,
      resumeDate: todayFormatted(),
      resumePlace: s.resumePlace,
      signatureName: s.fullName,
      signatureBase64: null,
      updatedAtIso: new Date().toISOString()
    };
  }

  return {
    DEFAULT_DECLARATION,
    ACCENTS,
    TEMPLATES,
    ROLES,
    todayFormatted,
    createGuidedStarter,
    createFullSample,
    getRole(id) {
      return ROLES.find((r) => r.id === id) || ROLES[0];
    },
    getTemplate(id) {
      return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
    }
  };
})();
