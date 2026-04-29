const express = require("express");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
require("dotenv").config();

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

const MAIL_USER = process.env.MAIL_USER;
const MAIL_APP_PASSWORD = process.env.MAIL_APP_PASSWORD;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || MAIL_USER;

const hasMailConfig = Boolean(MAIL_USER && MAIL_APP_PASSWORD && ADMIN_EMAIL);

// Email transporter setup
const transporter = hasMailConfig
    ? nodemailer.createTransport({
          service: "gmail",
          auth: {
              user: MAIL_USER,
              pass: MAIL_APP_PASSWORD
          }
      })
    : null;

if (!hasMailConfig) {
    console.warn(
        "Email is not configured. Set MAIL_USER, MAIL_APP_PASSWORD, and ADMIN_EMAIL environment variables."
    );
}

// Handle form submission
app.post("/submit", async (req, res) => {
    const { name, email, subject, message } = req.body;

    if (!transporter) {
        return res.status(500).send("Email service is not configured on the server.");
    }

    try {
        // 1. Email to Admin
        await transporter.sendMail({
            from: `ShopEase Contact <${MAIL_USER}>`,
            replyTo: email,
            to: ADMIN_EMAIL,
            subject: `New Query Submitted${subject ? ` - ${subject}` : ""}`,
            text: `
                Name: ${name}
                Email: ${email}
                Subject: ${subject || "N/A"}
                Message: ${message}
            `
        });

        // 2. Confirmation Email to Client
        await transporter.sendMail({
            from: `ShopEase Support <${MAIL_USER}>`,
            to: email,
            subject: "We Received Your Query",
            text: `Hi ${name},

We have received your query. Our team will get back to you shortly.

Subject:
${subject || "N/A"}

Your message:
${message}

Thank you!`
        });

        res.send("Query submitted successfully!");
    } catch (error) {
        console.error(error);
        res.status(500).send("Error sending email.");
    }
});

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});