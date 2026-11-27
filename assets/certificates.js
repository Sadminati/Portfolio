/* ==========================================================================
   CERTIFICATES
   --------------------------------------------------------------------------
   This is the only file you edit to add a certificate.

   1. Put the files in:  assets/certs/
        - the image ->  assets/certs/my-certificate.png   (PNG/JPG/WEBP)
        - the PDF   ->  assets/certs/my-certificate.pdf
   2. Copy one of the blocks below, change the values, done.

   Fields:
     title  : name of the certificate (shown on the card)
     issuer : who gave it
     date   : "2025", "March 2025" — anything you like
     image  : thumbnail path, or null (a paper mock is drawn instead)
     pdf    : path to the PDF, or null (the card then opens the image instead)
     tags   : skills this certificate backs up — keep them short
   ========================================================================== */

const CERTIFICATES = [
  {
    title: "Ultimate Canva Course — Become a Freelance Graphic Designer",
    issuer: "Udemy",
    date: "July 2026",
    image: "assets/certs/udemy-canva-freelance-graphic-design.webp",
    pdf: null,
    tags: ["Canva", "Graphic design", "Freelancing"]
  },
  {
    title: "Python Basics Coding for Absolute Beginners : Programming",
    issuer: "Udemy",
    date: "July 2026",
    image: "assets/certs/udemy-python-basics.webp",
    pdf: null,
    tags: ["Python", "Programming"]
  },
  {
    title: "Build a free website with WordPress",
    issuer: "Coursera",
    date: "August 2026",
    image: "assets/certs/coursera-wordpress.webp",
    pdf: null,
    tags: ["WordPress", "Web", "No-code"]
  }
];
