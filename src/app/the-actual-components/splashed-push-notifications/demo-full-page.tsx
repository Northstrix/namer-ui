"use client";

import React, { useRef } from "react";
import {
  SplashedPushNotifications,
  SplashedPushNotificationsHandle,
} from "@/app/the-actual-components/splashed-push-notifications/SplashedPushNotifications";
import RefinedChronicleButton from "@/app/the-actual-components/refined-chronicle-button/RefinedChronicleButton";

export default function SplashedPushNotificationsFullPageDemo() {
  const toastRef = useRef<SplashedPushNotificationsHandle>(null);

  return (
    <div className="flex flex-col justify-center items-center overflow-x-hidden scrollbar-hide p-4 gap-3 box-border">
      <div className="flex flex-col gap-3">
        {/* English Buttons (LTR) */}
        <div className="flex flex-wrap justify-center items-center gap-2.5 mt-1">
          <RefinedChronicleButton
            type="button"
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#0070E0"
            hoverBackgroundColor="#05478A"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createNotification(
                "help",
                "James Matthew Barrie",
                "Would you like an adventure now, or would you like to have your tea first?"
              )
            }
          >
            Help (LTR)
          </RefinedChronicleButton>
          <RefinedChronicleButton
            type="button"
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#03A65A"
            hoverBackgroundColor="#005E38"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createNotification(
                "success",
                "Anaïs Nin",
                "We don't see things as they are, we see them as we are."
              )
            }
          >
            Success (LTR)
          </RefinedChronicleButton>
          <RefinedChronicleButton
            type="button"
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#FC8621"
            hoverBackgroundColor="#C24914"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createNotification(
                "warning",
                "Oscar Wilde",
                "There are only two tragedies in life: One is not getting what one wants, and the other is getting it."
              )
            }
          >
            Warning (LTR)
          </RefinedChronicleButton>
          <RefinedChronicleButton
            type="button"
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#DB3056"
            hoverBackgroundColor="#851D41"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createNotification(
                "error",
                "Lao Tzu",
                "When I let go of what I am, I become what I might be."
              )
            }
          >
            Error (LTR)
          </RefinedChronicleButton>
        </div>

        {/* Hebrew Buttons (RTL) */}
        <div className="flex flex-wrap justify-center items-center gap-2.5 mb-1">
          <RefinedChronicleButton
            type="button"
            isRTL
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#0070E0"
            hoverBackgroundColor="#05478A"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createRtlNotification(
                "help",
                "ג'יימס מתיו בארי",
                "האם תרצי את ההרפתקה שלך עכשיו, או שמא נשתה תה לפני כן?"
              )
            }
          >
            Help (RTL)
          </RefinedChronicleButton>
          <RefinedChronicleButton
            type="button"
            isRTL
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#03A65A"
            hoverBackgroundColor="#005E38"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createRtlNotification(
                "success",
                "אנאיס נין",
                "אנחנו לא רואים את הדברים כפי שהם, אנחנו רואים אותם כפי שאנחנו."
              )
            }
          >
            Success (RTL)
          </RefinedChronicleButton>
          <RefinedChronicleButton
            type="button"
            isRTL
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#FC8621"
            hoverBackgroundColor="#C24914"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createRtlNotification(
                "warning",
                "אוסקר ויילד",
                "יש רק שתי טרגדיות בעולם הזה. האחת היא לא לקבל את מה שרוצים והשנייה היא לקבל."
              )
            }
          >
            Warning (RTL)
          </RefinedChronicleButton>
          <RefinedChronicleButton
            type="button"
            isRTL
            width={172}
            buttonHeight={44}
            borderRadius={6}
            fontSize={15}
            fontWeight={600}
            backgroundColor="#DB3056"
            hoverBackgroundColor="#851D41"
            textColor="#ffffff"
            hoverTextColor="#ffffff"
            onClick={() =>
              toastRef.current?.createRtlNotification(
                "error",
                "לאו צה",
                "כשאני מרפה ממי שאני, אני הופך למה שאפשרי עבורי להיות."
              )
            }
          >
            Error (RTL)
          </RefinedChronicleButton>
        </div>

        <SplashedPushNotifications ref={toastRef} />
      </div>
    </div>
  );
}
