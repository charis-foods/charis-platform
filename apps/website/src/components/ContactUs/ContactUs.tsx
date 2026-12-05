import "./ContactUs.css";
import { BsTelephoneFill } from "react-icons/bs";
import { MdArrowForward, MdCheck, MdEmail } from "react-icons/md";
import { useRef, useState, type SubmitEvent, type ReactElement } from "react";
import { useSearchParams } from "react-router-dom";
import StockistFields, { checkStockist, emptyStockist, firstStockistError, stockistMessage, type StockistErrors, type StockistField, type StockistValues } from "./StockistFields";
import { sendToWeb3Forms } from "./web3forms";

const portal = import.meta.env.DEV ? "http://localhost:5173/register" : "https://distributors.foodsfromcharis.com/register";

type Mode = "general" | "supermarket";

const modes: readonly Readonly<{ mode: Mode; label: string }>[] = [
  { mode: "general", label: "General" },
  { mode: "supermarket", label: "Supermarket" },
];

const modeOf = (type: string | null): Mode => (type === "supermarket" || type === "shop" ? "supermarket" : "general");

export default function ContactUs(): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const fromAddress = modeOf(searchParams.get("type"));
  const [mode, setMode] = useState<Mode>(fromAddress);
  const [addressMode, setAddressMode] = useState<Mode>(fromAddress);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [stockist, setStockist] = useState<StockistValues>(emptyStockist);
  const [stockistErrors, setStockistErrors] = useState<StockistErrors>({});
  const [status, setStatus] = useState<"" | "sending" | "success" | "error">("");
  const form = useRef<HTMLFormElement>(null);

  if (fromAddress !== addressMode) {
    setAddressMode(fromAddress);
    setMode(fromAddress);
    setStatus("");
  }

  const switchTo = (next: Mode): void => {
    setMode(next);
    setStatus("");
    setSearchParams(next === "supermarket" ? { type: "supermarket" } : {}, { replace: true });
  };

  const changeStockist = (field: StockistField, value: string): void => {
    setStockist((current) => ({ ...current, [field]: value }));
    setStockistErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submitGeneral = async (): Promise<void> => {
    setStatus("sending");

    const sent = await sendToWeb3Forms({
      name: fullName,
      email: email,
      subject: subject || "New message from Charis Foods website",
      message: message,
    });

    if (sent) {
      setStatus("success");
      setFullName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } else {
      setStatus("error");
    }
  };

  const submitStockist = async (): Promise<void> => {
    setStatus("");
    const found = checkStockist(stockist);
    setStockistErrors(found);
    const first = firstStockistError(found);
    if (first !== undefined) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();

      return;
    }
    setStatus("sending");
    const sent = await sendToWeb3Forms(stockistMessage(stockist));
    if (sent) {
      setStatus("success");
      setStockist(emptyStockist);
    } else {
      setStatus("error");
    }
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (mode === "supermarket") await submitStockist();
    else await submitGeneral();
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
      </div>
      <div className="contact__form">
        <span className="contact__formHeader">Leave Us Your Info</span>
        <span className="contact__formSubHeader">
          and we will get back to you.
        </span>
        <form className="contact__formForm" ref={form} noValidate={mode === "supermarket"} aria-label="Leave Us Your Info" onSubmit={(e) => { void handleSubmit(e) }}>
          <fieldset className="contact__switch" disabled={status === "sending"}>
            <legend className="contact__visuallyHidden">What is your message about?</legend>
            <div className="contact__switchOptions">
              {modes.map((option) => (
                <label key={option.mode} className="contact__switchOption">
                  <input
                    className="contact__switchInput"
                    type="radio"
                    name="enquiryType"
                    value={option.mode}
                    checked={mode === option.mode}
                    onChange={() => { switchTo(option.mode) }}
                  />
                  <span className="contact__switchText">
                    {mode === option.mode && <MdCheck aria-hidden="true" className="contact__switchMark" />}
                    {option.label}
                  </span>
                </label>
              ))}
              <a className="contact__switchLink" href={portal}>
                <span className="contact__switchText">
                  Distributor
                  <MdArrowForward aria-hidden="true" className="contact__switchArrow" />
                </span>
              </a>
            </div>
          </fieldset>
          {mode === "general" ? (
            <>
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
            </>
          ) : (
            <>
              <p className="contact__switchHint">
                Stock Charis products. Tell us about your business and we will contact you.
              </p>
              <StockistFields values={stockist} errors={stockistErrors} onChange={changeStockist} />
            </>
          )}
          <button
            type="submit"
            className="contact__formButton"
            disabled={status === "sending"}
          >
            {status === "sending" ? "Sending..." : mode === "supermarket" ? "Send enquiry" : "Submit"}
          </button>
          <div aria-live="polite">
            {status === "success" && (
              <p className="contact__formStatus contact__formStatusSuccess">
                {mode === "supermarket"
                  ? "Thank you. We will contact you soon."
                  : "Thanks for reaching out. We will get back to you within 24 hours on working days."}
              </p>
            )}
            {status === "error" && (
              <p className="contact__formStatus contact__formStatusError">
                Something went wrong. Please try again, or email us directly at
                admin@foodsfromcharis.com.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

