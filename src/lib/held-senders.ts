// Senders whose messages never reach the person they write to: they come only to Neil,
// who decides what to do (Neil 2026-12-25: "don't allow that email to contact anyone /
// if they try only send it to me"). Add an address here to hold it.
export const HELD_SENDERS: string[] = ["hello@usefulgoodsco.com"];
export const HOLD_TO = "neil@anytime-soccer.com";

export const isHeldSender = (email?: unknown) =>
  typeof email === "string" && HELD_SENDERS.includes(email.trim().toLowerCase());

/** The recipient to use: Neil when the sender is held, otherwise the normal one. */
export const holdTo = <T extends string>(sender: unknown, to: T): T | string => (isHeldSender(sender) ? HOLD_TO : to);
