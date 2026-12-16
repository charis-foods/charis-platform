import "./ContactUs.css";
import { BsTelephoneFill } from "react-icons/bs";
import { MdArrowForward, MdCheck, MdEmail } from "react-icons/md";
import { useEffect, useRef, useState, type SubmitEvent, type ReactElement } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { portalRegister } from "../../distributorSignUp";
import GeneralFields, { checkGeneral, emptyGeneral, firstGeneralError, generalMessage, type GeneralErrors, type GeneralField, type GeneralValues } from "./GeneralFields";
import StockistFields, { checkStockist, emptyStockist, firstStockistError, stockistMessage, type StockistErrors, type StockistField, type StockistValues } from "./StockistFields";
import { forgetSent, readKept, writeKept } from "./kept";
import { sendToWeb3Forms } from "./web3forms";

type Mode = "general" | "supermarket";
type Status = Readonly<{ mode: Mode; state: "sending" | "success" | "error" }>;

const modes: readonly Readonly<{ mode: Mode; label: string }>[] = [
  { mode: "general", label: "General" },
  { mode: "supermarket", label: "Supermarket" },
];

const modeOf = (type: string | null): Mode => (type === "supermarket" ? "supermarket" : "general");

export default function ContactUs(): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const fromAddress = modeOf(searchParams.get("type"));
  const [mode, setMode] = useState<Mode>(fromAddress);
  const [addressMode, setAddressMode] = useState<Mode>(fromAddress);
  const [kept] = useState(readKept);
  const [general, setGeneral] = useState<GeneralValues>(kept.general);
  const [generalErrors, setGeneralErrors] = useState<GeneralErrors>({});
  const [stockist, setStockist] = useState<StockistValues>(kept.stockist);
  const [stockistErrors, setStockistErrors] = useState<StockistErrors>({});
  const [status, setStatus] = useState<Status | null>(null);
  const [held, setHeld] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const statusMessage = useRef<HTMLParagraphElement>(null);
  const sending = status?.state === "sending";
  const shown = status !== null && status.mode === mode ? status.state : null;

  if (fromAddress !== addressMode) {
    if (sending || held) {
      if (!held) setHeld(true);
    } else {
      setAddressMode(fromAddress);
      setMode(fromAddress);
      setStatus(null);
    }
  } else if (held) {
    setHeld(false);
  }

  useEffect(() => {
    if (held && !sending) setSearchParams(addressMode === "supermarket" ? { type: "supermarket" } : {}, { replace: true });
  }, [held, sending, addressMode, setSearchParams]);

  useEffect(() => {
    if (status?.state === "success" || status?.state === "error") statusMessage.current?.focus();
  }, [status]);

  useEffect(() => {
    writeKept({ general, stockist });
  }, [general, stockist]);

  const switchTo = (next: Mode): void => {
    if (sending) return;
    setMode(next);
    setStatus(null);
    setSearchParams(next === "supermarket" ? { type: "supermarket" } : {}, { replace: true });
  };

  const changeGeneral = (field: GeneralField, value: string): void => {
    setGeneral((current) => ({ ...current, [field]: value }));
    setGeneralErrors((current) => ({ ...current, [field]: undefined }));
  };

  const changeStockist = (field: StockistField, value: string): void => {
    setStockist((current) => ({ ...current, [field]: value }));
    setStockistErrors((current) => ({ ...current, [field]: undefined }));
  };

  const focus = (name: string): void => {
    form.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
  };

  const send = async (sentFrom: Mode, fields: Readonly<Record<string, string>>, clear: () => void): Promise<void> => {
    setStatus({ mode: sentFrom, state: "sending" });
    const sent = await sendToWeb3Forms(fields);
    if (sent) {
      forgetSent(sentFrom === "general" ? "general" : "stockist");
      clear();
    }
    setStatus({ mode: sentFrom, state: sent ? "success" : "error" });
  };

  const submitGeneral = async (): Promise<void> => {
    const found = checkGeneral(general);
    setGeneralErrors(found);
    const first = firstGeneralError(found);
    if (first !== undefined) {
      focus(first);

      return;
    }
    await send("general", generalMessage(general), () => { setGeneral(emptyGeneral) });
  };

  const submitStockist = async (): Promise<void> => {
    const found = checkStockist(stockist);
    setStockistErrors(found);
    const first = firstStockistError(found);
    if (first !== undefined) {
      focus(first);

      return;
    }
    await send("supermarket", stockistMessage(stockist), () => { setStockist(emptyStockist) });
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (sending) return;
    setStatus(null);
    if (mode === "supermarket") await submitStockist();
    else await submitGeneral();
  };

  return (
    <div className="contactUs">
      <h1 className="contactUs__header">Contact Us</h1>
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
            <a className="contactUs__itemContentText contactUs__itemContentText2 contactUs__itemLink" href="tel:+2347038736024">
              +234 703 873 6024
            </a>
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
            <a className="contactUs__itemContentText contactUs__itemContentText2 contactUs__itemLink" href="mailto:enquiries@foodsfromcharis.com">
              enquiries@foodsfromcharis.com
            </a>
          </div>
        </div>
      </div>
      <div className="contact__form">
        <h2 className="contact__formHeader">Leave Us Your Info</h2>
        <span className="contact__formSubHeader">
          and we will get back to you.
        </span>
        <form className="contact__formForm" ref={form} noValidate aria-label="Leave Us Your Info" onSubmit={(e) => { void handleSubmit(e) }}>
          <fieldset className="contact__switch" disabled={sending}>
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
              <a
                className="contact__switchLink"
                href={portalRegister}
                aria-disabled={sending ? true : undefined}
                onClick={(e) => { if (sending) e.preventDefault() }}
              >
                <span className="contact__switchText">
                  Distributor
                  <MdArrowForward aria-hidden="true" className="contact__switchArrow" />
                </span>
              </a>
            </div>
          </fieldset>
          {mode === "general" && (
            <p className="contact__newTo">
              New to Charis? <Link to="/distributors">Read about becoming a distributor</Link>
            </p>
          )}
          <p className="contact__required">All fields are required unless marked optional.</p>
          <fieldset className="contact__entry" disabled={sending}>
            <legend className="contact__visuallyHidden">Your message</legend>
            {mode === "general" ? (
              <GeneralFields values={general} errors={generalErrors} onChange={changeGeneral} />
            ) : (
              <>
                <p className="contact__switchHint">
                  Stock Charis products. Tell us about your business and we will contact you.
                </p>
                <StockistFields values={stockist} errors={stockistErrors} onChange={changeStockist} />
              </>
            )}
          </fieldset>
          <button
            type="submit"
            className="contact__formButton"
            data-bottom-cta=""
            disabled={sending}
          >
            {sending ? "Sending..." : mode === "supermarket" ? "Send enquiry" : "Submit"}
          </button>
          <div aria-live="polite">
            {shown === "success" && (
              <p className="contact__formStatus contact__formStatusSuccess" ref={statusMessage} tabIndex={-1}>
                {mode === "supermarket"
                  ? "Thank you. We will contact you soon."
                  : "Thanks for reaching out. We will get back to you within 24 hours on working days."}
              </p>
            )}
            {shown === "error" && (
              <p className="contact__formStatus contact__formStatusError" ref={statusMessage} tabIndex={-1}>
                Something went wrong. Please try again, or email us directly at
                enquiries@foodsfromcharis.com.
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

