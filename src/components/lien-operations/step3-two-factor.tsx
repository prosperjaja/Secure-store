"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "../ui/mantine/button";

interface Step3Props {
  onNext: () => void;
  onBack: () => void;
}

export const Step3TwoFactor = ({ onNext, onBack }: Step3Props) => {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [timer, setTimer] = useState(56);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const isComplete = otp.every((digit) => digit !== "");

  return (
    <div className="flex flex-col gap-5 max-w-[600px]">
      <div>
        <h2 className="text-lg font-bold text-[#101828]">
          Two-Factor Authentication
        </h2>
        <p className="text-sm text-[#667085] mt-0.5">
          Enter the OTP sent to your registered mobile number
        </p>
      </div>

      {/* OTP Info */}
      <div className="border border-[#E5E7EB] rounded-xl p-4">
        <p className="text-sm font-medium text-[#101828]">
          OTP sent to +91****6789
        </p>
        <p className="text-xs text-[#667085] mt-1">Valid for 4 Minutes</p>
      </div>

      {/* Verify Identity */}
      <div className="border border-[#E5E7EB] rounded-xl p-6 flex flex-col items-center gap-4">
        <h3 className="text-base font-bold text-[#101828]">
          Verify Your Identity
        </h3>
        <p className="text-sm text-[#667085]">
          Enter the verification code sent to your email
        </p>
        <p className="text-xs text-[#667085]">
          We&apos;ve sent a 6-digit code to your email address
        </p>

        {/* OTP Inputs */}
        <div className="flex items-center gap-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-10 h-10 border border-[#D0D5DD] rounded-lg text-center text-sm font-medium text-[#101828] focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
            />
          ))}
        </div>

        {/* Timer and Resend */}
        <div className="flex items-center gap-6">
          <span className="text-xs text-[#667085]">In {timer} seconds</span>
          <button
            onClick={() => setTimer(56)}
            disabled={timer > 0}
            className={`text-xs cursor-pointer ${timer > 0 ? "text-[#4F46E5]" : "text-[#4F46E5] underline"}`}
          >
            Resend code
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={onBack}
          classNames={{
            root: "!rounded-lg !px-6 !border-[#D0D5DD] !text-[#344054] !bg-white hover:!bg-gray-50",
          }}
        >
          Back
        </Button>
        <Button
          disabled={!isComplete}
          onClick={onNext}
          classNames={{
            root: `!rounded-lg !px-6 !text-white ${isComplete ? "!bg-[#4F46E5] hover:!bg-[#4338CA]" : "!bg-[#4F46E5]/50"}`,
          }}
        >
          Send to supervisor for approval
        </Button>
      </div>
    </div>
  );
};
