# -*- coding: utf-8 -*-
"""
Rebuilds O. Abayomi & Associates index.html to the new copy brief.
Keeps the existing CSS, nav shell, scripts and file structure exactly.
Only the words, the section internals and a few new content blocks change.
"""
import re, html

SRC = '/tmp/abay/index.html'
OUT = '/tmp/abay/index.html'

s = open(SRC, encoding='utf-8').read()

def sect_span(cls):
    a = s.index('<section class="%s"' % cls)
    b = s.index('</section>', a) + len('</section>')
    # include leading indentation
    ls = s.rindex('\n', 0, a) + 1
    return ls, b

REPL = {}

# =====================================================================
# HERO
# =====================================================================
REPL['hero'] = '''    <section class="hero" id="home" aria-label="O. Abayomi & Associates introduction">
        <div class="hero-media">
            <img src="img/hero.jpg" alt="Professional legal office interior." loading="eager" fetchpriority="high">
        </div>
        <div class="container hero-inner">
            <div class="hero-content">
                <p class="hero-eyebrow reveal visible">
                    <span class="eb-long">O. Abayomi &amp; Associates &middot; Legal Practitioners</span>
                    <span class="eb-short">Ibadan &middot; Nigeria</span>
                </p>
                <h1 class="hero-title reveal visible">
                    Sound Counsel.<br><em>Deliberate Representation.</em>
                </h1>
                <p class="hero-copy reveal visible">
                    Based in Ibadan, Oyo State, O. Abayomi &amp; Associates is a Nigerian law firm advising and representing individuals, businesses and institutions across a range of legal matters. The firm&rsquo;s practice encompasses legal advisory, litigation, property transactions, corporate and commercial matters, arbitration, mediation and notarial services.
                </p>
                <div class="hero-buttons reveal visible">
                    <a href="#practice" class="btn-primary">
                        Explore Our Practice <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                    </a>
                    <a href="#contact" class="btn-secondary">
                        Contact the Firm
                    </a>
                </div>
            </div>
        </div>
        <div class="container hero-foot">
            <p class="hero-location">
                <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                Ibadan &middot; Oyo State &middot; Nigeria
            </p>
            <div class="scroll-indicator" aria-hidden="true">
                <span>Scroll to Explore</span>
                <i></i>
            </div>
        </div>
    </section>'''

# =====================================================================
# THE FIRM
# =====================================================================
REPL['firm'] = '''    <section class="firm" id="firm" aria-label="About the firm">
        <div class="firm-watermark" aria-hidden="true">A</div>
        <div class="container">
            <p class="section-label reveal">ABOUT O. ABAYOMI &amp; ASSOCIATES</p>
            <h2 class="section-title reveal">A Practice Built on<br><em>Professional Responsibility.</em></h2>
            <p class="section-subtitle reveal">O. Abayomi &amp; Associates provides advisory, transactional and dispute resolution services to individuals, businesses and institutions.</p>
            <div class="firm-grid">
                <div class="firm-copy reveal">
                    <p>
                        The firm&rsquo;s work encompasses contentious and non contentious matters, including litigation, property transactions, corporate and commercial instructions, arbitration, mediation and notarial services.
                        <br><br>
                        From its office in Ibadan, the firm receives instructions from clients across Oyo State, other parts of Nigeria and persons resident abroad. Consultations and professional engagements can be arranged to accommodate clients outside its immediate geographical location.
                        <br><br>
                        The firm recognises that every legal instruction carries distinct circumstances, obligations and consequences. Its approach is grounded in careful consideration of the facts, applicable law and the client&rsquo;s legitimate interests.
                    </p>
                    <div class="firm-divider" aria-hidden="true"></div>
                    <a href="#practice" class="statement-link">Explore Our Practice Areas <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                </div>
                <div class="firm-meta reveal reveal-delay-2">
                    <div class="firm-meta-item">
                        <span class="firm-meta-label">Managing Counsel</span>
                        <span class="firm-meta-value">Olusegun Abayomi, Esq.</span>
                    </div>
                    <div class="firm-meta-item">
                        <span class="firm-meta-label">Location</span>
                        <span class="firm-meta-value">Ibadan<br>Oyo State, Nigeria</span>
                    </div>
                    <div class="firm-meta-item">
                        <span class="firm-meta-label">Telephone</span>
                        <span class="firm-meta-value"><a href="tel:+2347039395019" style="color:inherit;text-decoration:none">+234 703 939 5019</a></span>
                    </div>
                    <div class="firm-meta-item">
                        <span class="firm-meta-label">Email</span>
                        <span class="firm-meta-value" style="font-size:1rem;word-break:break-word"><a href="mailto:soabayomi2013@gmail.com" style="color:inherit;text-decoration:none">soabayomi2013@gmail.com</a></span>
                    </div>
                </div>
            </div>
        </div>
    </section>'''

# =====================================================================
# PRACTICE AREAS
# =====================================================================
def practice_row(num, title, kicker, lede, body, items):
    lis = ''.join('\n                            <li>%s</li>' % i for i in items)
    return '''                <div class="practice-row reveal" role="listitem">
                    <span class="practice-number">%s</span>
                    <div class="practice-info">
                        <p class="practice-kicker">%s</p>
                        <h3 class="practice-title">%s</h3>
                        <p class="practice-description">
                            %s
                        </p>
                        <p class="practice-description">%s</p>
                        <p class="practice-services-label">Services include:</p>
                        <ul class="practice-sub">%s
                        </ul>
                    </div>
                    <a class="practice-arrow" href="#contact" aria-label="Enquire about %s"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                </div>''' % (num, kicker, title, lede, body, lis, html.escape(title))

rows = []
rows.append(practice_row(
    '01', 'Litigation',
    'COURT REPRESENTATION &middot; ADVOCACY &middot; DISPUTE MANAGEMENT',
    'Advocacy Informed by Preparation and Legal Judgment.',
    'Effective litigation requires a proper understanding of the facts, applicable law, available remedies and procedural requirements. The firm advises and represents clients in civil and criminal proceedings, as well as matrimonial causes. Its work includes the assessment of legal claims, preparation of court processes, development of case strategy, trial preparation and representation before the appropriate courts. Clients are advised on the legal position of their matters, the available courses of action and the procedural implications of each stage of proceedings.',
    ['Civil litigation', 'Criminal litigation', 'Matrimonial causes', 'Preparation and filing of court processes', 'Trial preparation and court representation', 'Post judgment proceedings and enforcement, where applicable']))
rows.append(practice_row(
    '02', 'Real Estate &amp; Construction',
    'PROPERTY TRANSACTIONS &middot; LAND INTERESTS &middot; DEVELOPMENT AGREEMENTS',
    'Protecting Interests in Property and Development.',
    'Property transactions demand careful attention to ownership, title documentation, contractual obligations and applicable statutory requirements. The firm advises on land acquisitions, title investigation, property documentation and the perfection of interests in land, including matters involving Governor&rsquo;s Consent. Its work also extends to leases, tenancy arrangements and construction or development agreements. Where disagreements arise over ownership, occupation, contractual obligations or other property interests, the firm advises on the relevant legal position and available remedies.',
    ['Land acquisition and title investigation', 'Verification of ownership and title documentation', 'Perfection of title and Governor&rsquo;s Consent', 'Leases and tenancy arrangements', 'Construction and development agreements', 'Property and land related disputes']))
rows.append(practice_row(
    '03', 'Corporate &amp; Commercial',
    'BUSINESS ESTABLISHMENT &middot; CORPORATE ADVISORY &middot; COMMERCIAL AGREEMENTS',
    'Legal Foundations for Commercial Activity.',
    'Businesses operate within a framework of corporate obligations, contractual relationships and regulatory requirements. Understanding these obligations is essential to establishing and conducting business responsibly. The firm advises businesses, founders and investors on business establishment, corporate documentation and commercial transactions. Its work includes assistance with incorporation, preparation and review of commercial agreements, corporate advisory and regulatory compliance matters. The objective is to help clients understand the legal implications of their business decisions and document their commercial relationships appropriately.',
    ['Business registration and incorporation', 'Corporate advisory', 'Drafting and review of commercial agreements', 'Corporate documentation', 'Regulatory advisory and compliance', 'Business and transactional legal support']))
rows.append(practice_row(
    '04', 'Arbitration &amp; Mediation',
    'ALTERNATIVE DISPUTE RESOLUTION &middot; NEGOTIATION &middot; SETTLEMENT',
    'Appropriate Processes for Resolving Disputes.',
    'The resolution of a dispute does not always require a conventional court proceeding. Depending on the nature of the disagreement, the parties&rsquo; contractual arrangements and the applicable law, alternative dispute resolution may offer an appropriate process. The firm advises clients on arbitration and mediation, assists with negotiations and settlement arrangements, and provides legal support throughout relevant proceedings. The choice of process is guided by the circumstances of the dispute, the remedies sought and the interests of the parties concerned.',
    ['Arbitration related legal advice and representation', 'Mediation support', 'Negotiation and settlement documentation', 'Review of arbitration agreements and dispute resolution clauses', 'Advice on appropriate dispute resolution processes']))
rows.append(practice_row(
    '05', 'Notary Services',
    'NOTARIAL ATTESTATION &middot; CERTIFICATION &middot; DOCUMENT EXECUTION',
    'Accuracy and Formality in Document Authentication.',
    'Notarial acts serve important evidential and documentary purposes. Their proper execution requires attention to the identity of the parties, the nature of the document and the formal requirements applicable to the transaction. The firm provides notarial services involving the attestation, authentication and certification of documents, subject to applicable requirements. Requests involving documents intended for use outside Nigeria are considered with reference to the requirements of the receiving authority and relevant jurisdiction. Notarisation alone does not guarantee acceptance by every foreign authority.',
    ['Powers of attorney', 'Affidavits and statutory declarations', 'Document attestation', 'Certification of documents', 'Instruments of protest', 'Notarial documentation for domestic and international use, subject to applicable requirements']))

REPL['practice'] = '''    <section class="practice" id="practice" aria-label="Areas of practice">
        <div class="container">
            <div class="practice-header">
                <p class="section-label reveal">AREAS OF PRACTICE</p>
                <h2 class="section-title reveal">Legal Services Across<br><em>Distinct Areas of Practice.</em></h2>
                <p class="section-subtitle reveal">The firm undertakes legal instructions involving disputes, property interests, commercial relationships and formal documentation. Each matter is considered on its individual facts and the legal requirements governing it.</p>
            </div>
            <div class="practice-list" role="list">
%s
            </div>
        </div>
    </section>''' % '\n\n'.join(rows)

# =====================================================================
# WHY CHOOSE US
# =====================================================================
intro = 'The handling of a legal matter requires more than familiarity with the law. It requires professional judgment, attention to detail and a clear understanding of the responsibilities owed to the client.'
why = [
    ('Professional Accountability', 'The firm places importance on the proper handling of instructions, professional oversight and accountability in the conduct of legal work.'),
    ('Clarity of Advice', 'Clients need to understand their legal position, available options and the implications of proposed action. The firm seeks to communicate legal issues in clear, practical terms.'),
    ('Attention to Individual Circumstances', 'No two legal matters are identical. Advice and representation are approached with consideration of the facts, applicable law and the particular interests involved.'),
]
why_items = ''.join('''
                <article class="why-item reveal">
                    <span class="why-num">%02d</span>
                    <h3 class="why-title">%s</h3>
                    <p class="why-copy">%s</p>
                </article>''' % (i + 1, t, c) for i, (t, c) in enumerate(why))

REPL['why'] = '''    <section class="why" id="why" aria-label="Our professional commitment">
        <div class="container">
            <div class="why-header">
                <p class="section-label reveal">OUR PROFESSIONAL COMMITMENT</p>
                <h2 class="section-title reveal">Sound Judgment.<br><em>Accountable Legal Service.</em></h2>
                <p class="section-subtitle reveal">%s</p>
            </div>
            <div class="why-grid">%s
            </div>
            <div class="commitment-strip reveal">
                <article class="commitment-item">
                    <h3 class="commitment-title">Transparency in Engagements</h3>
                    <p class="commitment-copy">The scope of an instruction, professional responsibilities and applicable fees should be understood before work proceeds. The firm places importance on communicating these matters clearly.</p>
                </article>
                <article class="commitment-item">
                    <h3 class="commitment-title">Accessible Legal Services</h3>
                    <p class="commitment-copy">The firm receives instructions from clients within and outside Nigeria. Consultations can be arranged remotely where physical attendance is impractical.</p>
                </article>
            </div>
        </div>
    </section>''' % (intro, why_items)

# =====================================================================
# HOW WE WORK  (replaces the one line statement, 5 steps)
# =====================================================================
steps = [
    ('Initial Enquiry', 'The firm receives the client&rsquo;s enquiry and establishes the general nature of the legal issue, transaction or assistance required.'),
    ('Preliminary Assessment', 'The relevant circumstances and available information are considered to identify the legal issues involved and determine whether the firm can accept the instruction.'),
    ('Scope and Engagement', 'Where the firm agrees to undertake the matter, the scope of work, professional responsibilities, applicable fees and relevant engagement terms are communicated to the client.'),
    ('Legal Work and Representation', 'The assigned legal practitioner undertakes the agreed work, including research, documentation, advisory services, negotiations or representation, as applicable.'),
    ('Communication and Further Action', 'Material developments are communicated to the client. Where further steps become necessary, the client is advised on the relevant legal position and available options.'),
]
step_items = ''.join('''
                <article class="step-item reveal">
                    <span class="step-num">%02d</span>
                    <div class="step-body">
                        <h3 class="step-title">%s</h3>
                        <p class="step-copy">%s</p>
                    </div>
                </article>''' % (i + 1, t, c) for i, (t, c) in enumerate(steps))

REPL['statement'] = '''    <section class="statement process" aria-label="The client engagement process">
        <span class="statement-mark" aria-hidden="true">&amp;</span>
        <div class="container">
            <p class="statement-label reveal">THE CLIENT ENGAGEMENT PROCESS</p>
            <div class="statement-body">
                <h2 class="statement-title reveal">A Clear Approach to <em>Every Instruction.</em></h2>
                <p class="statement-copy reveal">A properly managed legal engagement begins with understanding the matter and establishing the work required.</p>
            </div>
            <div class="step-list">%s
            </div>
        </div>
    </section>''' % step_items

# =====================================================================
# DISPUTE RESOLUTION
# =====================================================================
REPL['dispute'] = '''    <section class="dispute" id="dispute" aria-label="Dispute resolution">
        <div class="container">
            <div class="dispute-header">
                <p class="section-label reveal">RESOLVING LEGAL DISAGREEMENTS</p>
                <h2 class="section-title reveal">The Process Should<br><em>Reflect the Dispute.</em></h2>
                <p class="section-subtitle reveal">The appropriate approach to resolving a dispute depends on its subject matter, the parties involved, the remedies sought and the legal framework governing the disagreement. The firm advises clients on the available processes and provides legal support in litigation, arbitration and mediation.</p>
            </div>
            <div class="dispute-panels">
                <div class="dispute-panel reveal">
                    <i class="fa-solid fa-handshake dispute-panel-icon" aria-hidden="true"></i>
                    <h3 class="dispute-panel-title">Mediation</h3>
                    <p class="dispute-panel-copy">A facilitated process through which parties attempt to reach a mutually acceptable settlement with the assistance of a neutral third party. The firm assists clients in evaluating settlement proposals, preparing for mediation and documenting agreed terms.</p>
                </div>
                <div class="dispute-panel reveal reveal-delay-2">
                    <i class="fa-solid fa-scale-balanced dispute-panel-icon" aria-hidden="true"></i>
                    <h3 class="dispute-panel-title">Arbitration</h3>
                    <p class="dispute-panel-copy">The submission of a dispute to an independent arbitrator or tribunal for determination in accordance with the parties&rsquo; agreement and applicable law. The firm advises and represents clients in arbitration related matters, including the preparation of claims, responses and supporting documentation.</p>
                </div>
                <div class="dispute-panel reveal">
                    <i class="fa-solid fa-gavel dispute-panel-icon" aria-hidden="true"></i>
                    <h3 class="dispute-panel-title">Litigation</h3>
                    <p class="dispute-panel-copy">Where judicial determination is appropriate or necessary, litigation provides a formal process for resolving disputes through the courts. The firm advises and represents clients in the relevant proceedings, from preliminary assessment and preparation of court processes to trial and subsequent proceedings, where applicable.</p>
                </div>
            </div>
        </div>
    </section>'''

# =====================================================================
# TEAM
# =====================================================================
team = [
    ('OA', 'Olusegun Abayomi, Esq.', 'Managing Counsel',
     'Olusegun Abayomi leads O. Abayomi &amp; Associates and is responsible for the management and professional direction of the firm&rsquo;s practice. His stated areas of work encompass civil and criminal litigation, land and title matters, matrimonial causes and commercial disputes.',
     ['His role as Managing Counsel places him at the centre of the firm&rsquo;s professional oversight, with responsibility for maintaining attention to the legal and procedural requirements of matters entrusted to the practice.',
      'He provides leadership in the handling of client instructions and the direction of the firm&rsquo;s legal practice.']),
    ('OP', 'Oladipupo Taiwo Paul, Esq.', 'Head of Chambers',
     'Oladipupo Taiwo Paul is responsible for the administrative coordination of the chambers. His role encompasses client intake, records management, scheduling and the organisation of administrative processes associated with the firm&rsquo;s operations.',
     ['He supports the coordination of client communications and the orderly administration of the firm&rsquo;s files.']),
    ('OO', 'Oluwatimilehin A. Ogunrinde, Esq.', 'Associate',
     'Oluwatimilehin A. Ogunrinde contributes to the firm&rsquo;s litigation work, including case preparation, legal documentation and the coordination of litigation schedules.',
     ['His responsibilities include supporting the preparation and progression of contentious matters and assisting with the management of the firm&rsquo;s litigation diary.']),
    ('FO', 'Feranmi Victoria Olowe', 'Associate',
     'Feranmi Victoria Olowe contributes to the firm&rsquo;s legal research, drafting and preparation of client matters.',
     ['Her work includes the preparation of written opinions, pleadings and other legal documents, as well as the organisation of relevant legal authorities and supporting materials.']),
]
cards = []
for mono, name, role, bio, extra in team:
    ex = ''.join('\n                        <p>%s</p>' % e for e in extra)
    cards.append('''
                <article class="team-card reveal">
                    <div class="team-portrait" aria-hidden="true"><span>%s</span></div>
                    <h3 class="team-name">%s</h3>
                    <p class="team-role">%s</p>
                    <p class="team-bio">%s</p>
                    <button class="team-more" type="button" aria-expanded="false">Read More</button>
                    <div class="team-extra" hidden>%s
                    </div>
                </article>''' % (mono, name, role, bio, ex))

REPL['team'] = '''    <section class="leadership team" id="team" aria-label="Our team">
        <div class="container">
            <p class="section-label reveal">THE PEOPLE BEHIND THE PRACTICE</p>
            <h2 class="section-title reveal">Professional Responsibility.<br><em>Defined Roles.</em></h2>
            <p class="section-subtitle reveal">The firm&rsquo;s work is supported by legal practitioners and administrative personnel with responsibilities across client instructions, legal preparation and chambers administration.</p>
            <div class="team-grid">%s
            </div>
        </div>
    </section>''' % '\n'.join(cards)

# =====================================================================
# OFFICE  (hours become a table of seven rows)
# =====================================================================
hours = [('Monday', '08:00 &ndash; 19:00', 'Mon'), ('Tuesday', '08:00 &ndash; 19:00', 'Tue'),
         ('Wednesday', '08:00 &ndash; 19:00', 'Wed'), ('Thursday', '08:00 &ndash; 19:00', 'Thu'),
         ('Friday', '08:00 &ndash; 17:00', 'Fri'), ('Saturday', 'Closed', 'Sat'), ('Sunday', 'Closed', 'Sun')]
hrows = ''.join('''
                        <div class="hours-row hours-row-full">
                            <span class="hours-day">%s</span>
                            <span>%s</span>
                        </div>''' % (d, h) for d, h, _ in hours)

REPL['location'] = '''    <section class="location" id="location" aria-label="Our office">
        <div class="container">
            <div class="location-header">
                <p class="section-label reveal">VISIT THE FIRM</p>
                <h2 class="location-title reveal">Our Office<br><em>in Ibadan.</em></h2>
                <p class="section-subtitle reveal">O. Abayomi &amp; Associates receives clients at Emi Abata Legal Heritage Building, opposite Gateway Baptist Church, Iso Pako Road, Ibadan.</p>
                <p class="location-sub reveal">Office consultations are available by appointment. Clients outside Ibadan may contact the firm to arrange an appropriate remote consultation.</p>
            </div>
            <div class="location-dossier reveal">
                <div class="location-visual" role="img" aria-label="Office premises of O. Abayomi &amp; Associates">
                    <img src="img/office.jpg" alt="Office premises of O. Abayomi &amp; Associates." loading="lazy">
                </div>
                <div class="location-details">
                    <div class="location-marker">
                        <i class="fa-solid fa-location-dot" aria-hidden="true"></i>
                        OFFICE ADDRESS
                    </div>
                    <address class="location-address">
                        <strong>O. Abayomi &amp; Associates</strong><br>
                        Emi Abata Legal Heritage Building<br>
                        Opposite Gateway Baptist Church<br>
                        Iso Pako Road<br>
                        Ibadan, Oyo State<br>
                        Nigeria
                    </address>
                    <a class="location-directions" href="https://www.google.com/maps/search/?api=1&amp;query=Emi+Abata+Legal+Heritage+Building%%2C+Iso+Pako+Road%%2C+Ibadan%%2C+Oyo+State%%2C+Nigeria" target="_blank" rel="noopener noreferrer">
                        <i class="fa-solid fa-diamond-turn-right" aria-hidden="true"></i> Get Directions
                    </a>
                    <div class="location-hours">
                        <h3 class="location-hours-title">OFFICE HOURS</h3>
                        <div id="hoursStatus" class="hours-status closed" aria-live="polite">
                            <i class="fa-solid fa-circle" aria-hidden="true"></i>
                            <span id="hoursStatusText">CLOSED NOW</span>
                        </div>%s
                        <p class="hours-note">Office visits are by appointment.</p>
                    </div>
                </div>
            </div>
            <div class="office-map reveal">
                <div class="office-map-frame">
                    <iframe src="https://maps.google.com/maps?q=O.%%20Abayomi%%20%%26%%20Associates%%2C%%20Iso%%20Pako%%20Road%%2C%%20Ibadan&amp;z=16&amp;output=embed" title="Location of O. Abayomi &amp; Associates, Iso Pako Road, Ibadan" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
                </div>
                <div class="office-map-bar">
                    <span class="office-map-label">O. Abayomi &amp; Associates, Emi Abata Legal Heritage Building, Iso Pako Road, Ibadan</span>
                    <a class="office-map-link" href="https://www.google.com/maps/search/?api=1&amp;query=Emi+Abata+Legal+Heritage+Building%%2C+Iso+Pako+Road%%2C+Ibadan%%2C+Oyo+State%%2C+Nigeria" target="_blank" rel="noopener noreferrer">
                        Open in Google Maps
                        <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                    </a>
                </div>
            </div>
        </div>
    </section>''' % hrows

open(OUT, 'w', encoding='utf-8').write(s)
print('stage 1 script ready')
