import "./ContactUs.css";
import { BsTelephoneFill } from "react-icons/bs";
import { MdEmail, MdLocationOn } from "react-icons/md";
import { useState, type SubmitEvent, type ReactElement } from "react";
import { z } from "zod";
const WEB3FORMS_ACCESS_KEY = "41f64529-b77b-4187-ba14-99d8ff6dda8a";

export default function ContactUs(): ReactElement {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"" | "sending" | "success" | "error">("");

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setStatus("sending");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          name: fullName,
          email: email,
          subject: subject || "New message from Charis Foods website",
          message: message,
        }),
      });

      const result = z.object({ success: z.boolean() }).safeParse(await response.json());

      if (result.success && result.data.success) {
        setStatus("success");
        setFullName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="contactUs">
      <span className="contactUs__header">Contact Us</span>
      <span className="contactUs__subHeader">Get in touch with us</span>
      <div className="contactUs__items">
        <div className="contactUs__item">
          <div className="contactUs__iconContainer">
            <div className="contactUs__iconBackground"></div>
            <BsTelephoneFill />
          </div>
          <span className="contactUs__itemName">Phone</span>
          <div className="contactUs__content">
            <span className="contactUs__itemContentText">
              Give us a call on anything
            </span>
            <span className="contactUs__itemContentText contactUs__itemContentText2">
              +234 703 873 6024
            </span>
          </div>
        </div>
        <div className="contactUs__item">
          <div className="contactUs__iconContainer">
            <div className="contactUs__iconBackground"></div>
            <MdEmail />
          </div>
          <span className="contactUs__itemName">Email</span>
          <div className="contactUs__content">
            <span className="contactUs__itemContentText">
              We usually respond within 24 hours on working days
            </span>
            <span className="contactUs__itemContentText contactUs__itemContentText2">
              admin@foodsfromcharis.com
            </span>
          </div>
        </div>
        <div className="contactUs__item">
          <div className="contactUs__iconContainer">
            <div className="contactUs__iconBackground"></div>
            <MdLocationOn />
          </div>
          <span className="contactUs__itemName">Location</span>
          <div className="contactUs__content">
            <span className="contactUs__itemContentText">
              Rumuodara, Port Harcourt, Rivers State - Nigeria
            </span>
          </div>
        </div>
      </div>
      <div className="contact__form">
        <span className="contact__formHeader">Leave Us Your Info</span>
        <span className="contact__formSubHeader">
          and we will get back to you.
        </span>
        <form className="contact__formForm" onSubmit={(e) => { void handleSubmit(e) }}>
          <div className="contact__formRow1">
            <div className="contact__formRowColumn">
              <input
                type="text"
                value={fullName}
                onChange={(e) => { setFullName(e.target.value) }}
                placeholder="Full Name"
                required
              />
            </div>
            <div className="contact__formRowColumn">
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value) }}
                placeholder="Email"
                required
              />
            </div>
          </div>
          <div className="contact__formRow2">
            <div className="contact__formRowColumn">
              <input
                type="text"
                placeholder="Subject"
                value={subject}
                onChange={(e) => { setSubject(e.target.value) }}
              />
            </div>
          </div>
          <div className="contact__formRow3">
            <div className="contact__formRowColumn">
              <textarea
                cols={30}
                rows={10}
                placeholder="Message"
                value={message}
                onChange={(e) => { setMessage(e.target.value) }}
                required
              ></textarea>
            </div>
          </div>
          <button
            type="submit"
            className="contact__formButton"
            disabled={status === "sending"}
          >
            {status === "sending" ? "Sending..." : "Submit"}
          </button>
          {status === "success" && (
            <p className="contact__formStatus contact__formStatusSuccess">
              Thanks for reaching out. We will get back to you within 24 hours on
              working days.
            </p>
          )}
          {status === "error" && (
            <p className="contact__formStatus contact__formStatusError">
              Something went wrong. Please try again, or email us directly at
              admin@foodsfromcharis.com.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

