import { emailLayout, BRAND_NAME } from "../layout";
import { emailButton, emailHeading, emailParagraph, emailAlert, emailInfoTable, emailInfoRow } from "../components";

export const referralBonusEarnedEmail = (
  username: string,
  bonusAmount: string,
  referredUsername: string,
  depositAmount: string,
  dashboardUrl: string
): string =>
  emailLayout(
    `Referral Bonus Earned! - ${BRAND_NAME}`,
    `
    ${emailHeading("Referral Commission Earned! 🎉")}
    ${emailParagraph(`Hello <strong>${username}</strong>,`)}
    ${emailParagraph(
      `Great news! Your referred trader <strong>${referredUsername}</strong> has just completed their first deposit of <strong>${depositAmount}</strong>.`
    )}
    ${emailAlert(
      `You earned an instant 3% referral commission of <strong>${bonusAmount}</strong>!`,
      "success"
    )}
    ${emailInfoTable(
      emailInfoRow("Referred Trader", referredUsername) +
      emailInfoRow("First Deposit Amount", depositAmount) +
      emailInfoRow("Commission Rate", "3%") +
      emailInfoRow("Commission Earned", bonusAmount) +
      emailInfoRow("Cashout Requirement", "$20.00 Minimum")
    )}
    ${emailParagraph(
      "Your bonus has been credited to your Referral Bonus balance. Once your referral balance reaches $20.00, you can cash it out directly to your trading account at any time!"
    )}
    ${emailButton("View Referral Dashboard", dashboardUrl)}
    `
  );

export const newReferralRegisteredEmail = (
  username: string,
  referredUsername: string,
  dashboardUrl: string
): string =>
  emailLayout(
    `New Referral Registered - ${BRAND_NAME}`,
    `
    ${emailHeading("New Trader Joined via Your Link! 👥")}
    ${emailParagraph(`Hello <strong>${username}</strong>,`)}
    ${emailParagraph(
      `Trader <strong>${referredUsername}</strong> just signed up using your unique referral link.`
    )}
    ${emailAlert(
      "You will receive an instant 3% cash bonus once they complete their first deposit!",
      "success"
    )}
    ${emailInfoTable(
      emailInfoRow("New Referral", referredUsername) +
      emailInfoRow("Reward Eligibility", "3% of First Deposit") +
      emailInfoRow("Status", "Registered - Awaiting First Deposit")
    )}
    ${emailButton("Track Referrals", dashboardUrl)}
    `
  );

export const referralCashoutEmail = (
  username: string,
  cashoutAmount: string,
  newBalance: string,
  dashboardUrl: string
): string =>
  emailLayout(
    `Referral Bonus Cashed Out - ${BRAND_NAME}`,
    `
    ${emailHeading("Referral Bonus Cashed Out! 💰")}
    ${emailParagraph(`Hello <strong>${username}</strong>,`)}
    ${emailParagraph(
      `Your request to cash out your referral bonus has been processed successfully.`
    )}
    ${emailAlert(
      `<strong>${cashoutAmount}</strong> has been transferred directly into your available trading balance.`,
      "success"
    )}
    ${emailInfoTable(
      emailInfoRow("Cashed Out Amount", cashoutAmount) +
      emailInfoRow("Destination", "Available Trading Balance") +
      emailInfoRow("New Available Balance", newBalance) +
      emailInfoRow("Status", "Completed")
    )}
    ${emailButton("Go to Transactions", dashboardUrl)}
    `
  );
