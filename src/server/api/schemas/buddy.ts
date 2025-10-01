import { z } from "zod";

const trimmedString = z.string().trim().min(1, "Value is required.");

/**
 * Schema for sending a buddy invitation.
 */
export const sendBuddyInviteInputSchema = z
	.object({
		partnerId: trimmedString,
	})
	.strict();

/**
 * Schema for responding to a pending buddy invitation.
 */
export const respondToBuddyInviteInputSchema = z
	.object({
		pairId: trimmedString,
		action: z.enum(["ACCEPT", "DECLINE"] as const),
	})
	.strict();

export type SendBuddyInviteInput = z.infer<typeof sendBuddyInviteInputSchema>;
export type RespondToBuddyInviteInput = z.infer<typeof respondToBuddyInviteInputSchema>;
