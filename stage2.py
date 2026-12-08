# -*- coding: utf-8 -*-
"""Stage 2: contact, footer, nav, JS, CSS additions, head meta. Run after newcopy.py."""
import re

SRC = '/tmp/abay/index.html'
s = open(SRC, encoding='utf-8').read()
exec(open('/tmp/abay/newcopy.py').read().split("open(OUT,")[0].replace("s = open(SRC, encoding='utf-8').read()",""))  # reuse REPL dict

# ---------------- apply section replacements ----------------
for k, v in REPL.items():
    a0 = s.index('<section class="%s"' % {'hero':'hero','firm':'firm','practice':'practice','why':'why','statement':'statement','dispute':'dispute','team':'leadership team','location':'location'}[k])
    ls = s.rindex('\n', 0, a0) + 1
    b = s.index('</section>', a0) + len('</section>')
    s = s[:ls] + v + s[b:]

# ---------------- CONTACT ----------------
a0 = s.index('<section class="contact"')
ls = s.rindex('\n', 0, a0) + 1
b = s.index('</section>', a0) + len('</section>')
contact = '''    <section class="contact" id="contact" aria-label="Contact the firm">
        <div class="container">
            <p class="section-label reveal">ENQUIRIES &amp; APPOINTMENTS</p>
            <div class="contact-grid">
                <div class="contact-info">
                    <h2 class="contact-title reveal">Discuss Your<br><em>Legal Matter.</em></h2>
                    <p class="section-subtitle reveal" style="margin-bottom:26px">For legal advice, representation or assistance with a legal transaction, contact O. Abayomi &amp; Associates. Provide a brief description of your enquiry and the firm will review the information to determine the appropriate next step.</p>
                    <div class="contact-details reveal">
                        <div class="contact-detail">
                            <span class="contact-detail-label">Telephone</span>
                            <a class="contact-detail-value" href="tel:+2347039395019">+234 703 939 5019</a>
                        </div>
                        <div class="contact-detail">
                            <span class="contact-detail-label">Email</span>
                            <a class="contact-detail-value contact-detail-email" href="mailto:soabayomi2013@gmail.com">soabayomi2013@gmail.com</a>
                        </div>
                        <div class="contact-detail">
                            <span class="contact-detail-label">Office</span>
                            <span class="contact-detail-value contact-detail-address">Emi Abata Legal Heritage Building, opposite Gateway Baptist Church, Iso Pako Road, Ibadan, Oyo State, Nigeria.</span>
                        </div>
                    </div>
                    <div class="contact-actions reveal">
                        <a href="tel:+2347039395019" class="contact-btn contact-btn-call" aria-label="Call +234 703 939 5019">
                            <i class="fa-solid fa-phone" aria-hidden="true"></i> Call the Firm
                        </a>
                        <a href="mailto:soabayomi2013@gmail.com" class="contact-btn"><i class="fa-solid fa-envelope" aria-hidden="true"></i> Email the Firm</a>
                        <a href="https://wa.me/2347039395019?text=Hello%20O.%20Abayomi%20%26%20Associates%2C%20I%20would%20like%20to%20make%20an%20enquiry%20about%20your%20legal%20services." target="_blank" rel="noopener noreferrer" class="contact-btn contact-btn-whatsapp" aria-label="Start a WhatsApp conversation with the firm">
                            <i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Start a WhatsApp Conversation
                        </a>
                    </div>
                </div>
                <div class="contact-form-wrap reveal reveal-delay-2">
                    <div class="noscript-contact" style="display:none">
                        <p class="noscript-contact-title">Message the firm directly</p>
                        <p class="noscript-contact-copy">The enquiry form needs JavaScript. You can still reach the firm now, and a message sent this way reaches a person.</p>
                        <a class="contact-btn" href="mailto:soabayomi2013@gmail.com"><i class="fa-solid fa-envelope" aria-hidden="true"></i> Email the Firm</a>
                        <a class="contact-btn" href="tel:+2347039395019" style="margin-top:10px"><i class="fa-solid fa-phone" aria-hidden="true"></i> Call +234 703 939 5019</a>
                        <a class="contact-btn" href="https://wa.me/2347039395019?text=Hello%20O.%20Abayomi%20%26%20Associates%2C%20I%20would%20like%20to%20make%20an%20enquiry." target="_blank" rel="noopener noreferrer" style="margin-top:10px"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> Chat with the Firm</a>
                    </div>
                    <p class="form-head-title reveal">SEND AN ENQUIRY</p>
                    <h3 class="form-head-sub reveal">How May We Assist You?</h3>
                    <form class="contact-form" id="contactForm" method="post" action="https://formsubmit.co/soabayomi2013@gmail.com" novalidate aria-label="Enquiry form">
                        <input type="hidden" name="_subject" value="New enquiry from the firm website">
                        <input type="hidden" name="_template" value="table">
                        <input type="hidden" name="_captcha" value="false">
                        <div class="form-group">
                            <label class="form-label" for="fullName">Full Name</label>
                            <input class="form-input" type="text" id="fullName" name="Full Name" placeholder="Enter your full name." required autocomplete="name">
                            <span class="form-error" id="fullNameError" aria-live="polite">Please enter your full name.</span>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="phone">Phone Number</label>
                            <input class="form-input" type="tel" id="phone" name="Phone Number" placeholder="Enter your phone number." required autocomplete="tel">
                            <span class="form-error" id="phoneError" aria-live="polite">Please enter a valid phone number.</span>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="email">Email Address</label>
                            <input class="form-input" type="email" id="email" name="Email Address" placeholder="Enter your email address." required autocomplete="email">
                            <span class="form-error" id="emailError" aria-live="polite">Please enter a valid email address.</span>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="service">Service Required</label>
                            <select class="form-select" id="service" name="Service Required" required>
                                <option value="" selected disabled>Select a legal service.</option>
                                <option value="Litigation">Litigation</option>
                                <option value="Real Estate &amp; Construction">Real Estate &amp; Construction</option>
                                <option value="Corporate &amp; Commercial">Corporate &amp; Commercial</option>
                                <option value="Arbitration &amp; Mediation">Arbitration &amp; Mediation</option>
                                <option value="Notary Services">Notary Services</option>
                                <option value="General Enquiry">General Enquiry</option>
                            </select>
                            <span class="form-error" id="serviceError" aria-live="polite">Please select a service.</span>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="enquiry">Brief Description of Enquiry</label>
                            <textarea class="form-textarea" id="enquiry" name="Enquiry" rows="4" placeholder="Briefly describe the legal assistance you require." required></textarea>
                            <span class="form-error" id="enquiryError" aria-live="polite">Please provide a brief description of your enquiry.</span>
                        </div>
                        <p class="form-privacy">
                            <strong>Privacy Notice.</strong> Please do not submit confidential, privileged or sensitive personal information through this initial enquiry form. Further information may be requested through an appropriate channel if the firm agrees to consider your instruction.
                        </p>
                        <button class="form-submit" type="submit">
                            Submit Enquiry <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                        </button>
                        <div class="form-failure" id="formFailure" role="alert">
                            <p class="form-success-title" style="color:#C3A874">We Could Not Submit Your Enquiry.</p>
                            <p class="form-success-copy">An error occurred while submitting your enquiry. Please try again or contact the firm directly by telephone or email.</p>
                            <a class="form-success-call" href="tel:+2347039395019">Call +234 703 939 5019 <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                            <a class="form-success-call" href="mailto:soabayomi2013@gmail.com">Email the Firm <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                        </div>
                        <div class="form-success" id="formSuccess" role="status" aria-live="polite">
                            <p class="form-success-title">Thank You for Your Enquiry.</p>
                            <p class="form-success-copy">Your enquiry has been submitted successfully. The firm will review the information provided and respond through the contact details supplied.</p>
                            <a class="form-success-call" href="#home">Return to Website <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </section>'''
s = s[:ls] + contact + s[b:]

# ---------------- FOOTER ----------------
a0 = s.index('<footer class="site-footer"')
ls = s.rindex('\n', 0, a0) + 1
b = s.index('</footer>') + len('</footer>')
footer = '''    <footer class="site-footer" role="contentinfo">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <svg class="footer-crest" viewBox="0 0 44 44" fill="none" aria-hidden="true">
                        <circle cx="22" cy="22" r="20.4" stroke="currentColor" stroke-width=".8" opacity=".55"/>
                        <circle cx="22" cy="22" r="16.4" stroke="currentColor" stroke-width=".5" opacity=".28"/>
                        <text x="22" y="26.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="12.5" letter-spacing="1.4" fill="currentColor">OA</text>
                    </svg>
                    <span class="footer-logo-main">O. ABAYOMI &amp; ASSOCIATES</span>
                    <span class="footer-logo-sub">Legal Practitioners</span>
                    <p class="footer-tagline">Sound Counsel. Deliberate Representation.</p>
                    <p class="footer-tagline footer-tagline-2">Legal Practitioners, Ibadan, Oyo State, Nigeria. Providing legal advice, representation and professional services to individuals, businesses and institutions.</p>
                </div>
                <div class="footer-col">
                    <h3 class="footer-col-title">QUICK LINKS</h3>
                    <ul>
                        <li><a href="#home">Home</a></li>
                        <li><a href="#firm">The Firm</a></li>
                        <li><a href="#practice">Practice Areas</a></li>
                        <li><a href="#team">Our Team</a></li>
                        <li><a href="#contact">Contact</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h3 class="footer-col-title">AREAS OF PRACTICE</h3>
                    <ul>
                        <li><a href="#practice">Litigation</a></li>
                        <li><a href="#practice">Real Estate &amp; Construction</a></li>
                        <li><a href="#practice">Corporate &amp; Commercial</a></li>
                        <li><a href="#practice">Arbitration &amp; Mediation</a></li>
                        <li><a href="#practice">Notary Services</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h3 class="footer-col-title">CONTACT INFORMATION</h3>
                    <ul>
                        <li><a href="tel:+2347039395019">+234 703 939 5019</a></li>
                        <li><a href="mailto:soabayomi2013@gmail.com">soabayomi2013@gmail.com</a></li>
                        <li>Ibadan, Oyo State, Nigeria.</li>
                    </ul>
                    <a href="#contact" class="footer-contact-cta">Contact the Firm <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
                </div>
            </div>
            <div class="footer-legal">
                <p class="footer-disclaimer">
                    <strong>Legal Disclaimer.</strong> The information provided on this website is for general informational purposes only. It does not constitute legal advice and should not be relied upon as a substitute for advice on the specific circumstances of a matter.
                </p>
                <p class="footer-disclaimer">
                    Accessing this website or submitting an enquiry does not, by itself, establish a solicitor client relationship with O. Abayomi &amp; Associates. A professional relationship arises only upon the firm&rsquo;s acceptance of an instruction and completion of the necessary engagement arrangements.
                </p>
            </div>
            <div class="footer-bottom">
                <p class="footer-copyright">&copy; 2026 O. Abayomi &amp; Associates. All Rights Reserved.</p>
                <a href="#home" class="footer-top-link">Back to Top <i class="fa-solid fa-arrow-up" aria-hidden="true"></i></a>
            </div>
        </div>
    </footer>'''
s = s[:ls] + footer + s[b:]

# ---------------- NAV WORDS ----------------
s = s.replace('<a href="#practice" role="menuitem">Practice</a>', '<a href="#practice" role="menuitem">Practice Areas</a>')
s = s.replace('<a href="#practice" class="mobile-link">Practice</a>', '<a href="#practice" class="mobile-link">Practice Areas</a>')
s = s.replace('aria-label="Consult the Firm">\n                Consult the Firm', 'aria-label="Contact the Firm">\n                Contact the Firm')
s = s.replace('>Consult the Firm<', '>Contact the Firm<')
s = s.replace('<i class="fa-solid fa-xmark" aria-hidden="true"></i><span>CLOSE</span>',
              '<i class="fa-solid fa-xmark" aria-hidden="true"></i><span>Close Menu</span>')
s = s.replace('aria-label="Close menu"', 'aria-label="Close navigation"')
s = s.replace('<button class="nav-hamburger" id="navHamburger" aria-label="Toggle menu"',
              '<button class="nav-hamburger" id="navHamburger" aria-label="Open Menu"')
s = s.replace('<span>Scroll</span>', '<span>Scroll to Explore</span>')

# ---------------- HEAD META ----------------
s = s.replace('<meta name="description" content="O. Abayomi & Associates is a law firm in Ibadan, Nigeria, instructed in litigation, real estate and construction law, corporate and commercial practice, arbitration and mediation, and notary services.">',
              '<meta name="description" content="O. Abayomi & Associates is a Nigerian law firm in Ibadan, Oyo State, advising and representing individuals, businesses and institutions in litigation, property transactions, corporate and commercial matters, arbitration, mediation and notarial services.">')
s = s.replace('<meta property="og:description" content="A law firm in Ibadan, Nigeria, instructed in litigation, real estate and construction law, corporate and commercial practice, arbitration and mediation, and notary services.">',
              '<meta property="og:description" content="Sound Counsel. Deliberate Representation. A Nigerian law firm in Ibadan, Oyo State, advising individuals, businesses and institutions.">')

open(SRC, 'w', encoding='utf-8').write(s)
print('stage 2 written', len(s))
