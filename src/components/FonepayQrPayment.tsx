"use client";

import { useEffect, useRef, useState } from "react";

interface FonepayQrProps {
  invoiceId: string;
  amount: number;
  onConfirmed?: (paymentId?: string) => void;
}

export function FonepayQrPayment({ invoiceId, amount, onConfirmed }: FonepayQrProps) {
  const [status, setStatus] = useState<string>("idle");
  const [qrData, setQrData] = useState<string | null>(null);
  const [prn, setPrn] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, []);

  async function verifyPayment(targetPrn: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/fonepay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prn: targetPrn }),
      });
      const data = await res.json();
      if (data.verified) {
        setStatus("CONFIRMED PAID");
        socketRef.current?.close();
        onConfirmed?.(data.paymentId);
      } else {
        setStatus("not yet verified — try again after completing payment");
      }
    } catch {
      setStatus("verification error — please retry");
    } finally {
      setBusy(false);
    }
  }

  async function generateQr() {
    setBusy(true);
    setStatus("generating dynamic QR...");
    try {
      const res = await fetch("/api/fonepay/generate-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, amount }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "failed to generate QR");
        return;
      }

      setQrData(data.dynamicQrData);
      setPrn(data.prn);
      setStatus("waiting for scan...");

      if (socketRef.current) socketRef.current.close();
      const ws = new WebSocket(data.websocketUrl);
      socketRef.current = ws;

      ws.onmessage = (event) => {
        try {
          let msg = JSON.parse(event.data);
          if (typeof msg.transactionStatus === "string") {
            msg = JSON.parse(msg.transactionStatus);
          }

          if (msg.qrVerified === true || msg.scanned === true) {
            setStatus("scanned — waiting for payment");
          }
          if (msg.paymentSuccess === true || msg.paymentStatus === "SUCCESS") {
            setStatus("paid — confirming with server...");
            void verifyPayment(data.prn);
          }
          if (msg.paymentSuccess === false || msg.paymentStatus === "FAILED") {
            setStatus("payment failed — please regenerate QR");
            ws.close();
          }
        } catch {
          // Ignore malformed keepalive frames
        }
      };

      ws.onerror = () => {
        setStatus("live socket unavailable — use Check Status after paying");
      };
    } catch {
      setStatus("network error generating QR");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-base">Pay via Fonepay Dynamic QR</h3>
          <p className="text-sm text-muted-foreground">Amount: NPR {amount.toFixed(2)}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={generateQr}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
          >
            Generate QR
          </button>
          {prn && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void verifyPayment(prn)}
              className="px-4 py-2 rounded-lg border bg-card text-sm font-medium hover:bg-secondary disabled:opacity-60"
            >
              Check Status
            </button>
          )}
        </div>
      </div>

      <p className="text-sm font-medium text-primary">Status: {status}</p>

      {qrData && (
        <div className="rounded-lg border bg-muted p-3">
          <p className="text-xs text-muted-foreground mb-1">
            PRN: <span className="font-mono">{prn}</span>
          </p>
          <p className="text-xs font-mono break-all select-all">{qrData}</p>
        </div>
      )}
    </div>
  );
}
