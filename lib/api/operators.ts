import { axiosInstance } from "@/lib/axios"
import type { UserOperator } from "@/lib/types"

export type Operator = UserOperator

export interface OperatorWithPin extends Operator {
  pin: string
}

export const operatorsQueryKey = (userId: string) =>
  ["operators", userId] as const

export async function fetchOperators(userId: string) {
  const response = await axiosInstance.get<Operator[]>("/auth/operators", {
    params: { user_id: userId },
  })
  return response.data
}

export async function createOperator(payload: {
  user_id: string
  full_name: string
  username: string
  pin?: string
}) {
  const response = await axiosInstance.post<OperatorWithPin>(
    "/auth/operators",
    payload
  )
  return response.data
}

export async function updateOperator(
  operatorId: string,
  payload: { full_name?: string; active?: boolean }
) {
  const response = await axiosInstance.patch<Operator>(
    `/auth/operators/${encodeURIComponent(operatorId)}`,
    payload
  )
  return response.data
}

/** Resets the PIN and returns the new (temporary) one, shown once. */
export async function resetOperatorPin(operatorId: string) {
  const response = await axiosInstance.post<OperatorWithPin>(
    `/auth/operators/${encodeURIComponent(operatorId)}/reset-pin`,
    {}
  )
  return response.data
}

/** DELETE /auth/operators/{id} → permanently removes the operator login. */
export async function deleteOperator(operatorId: string) {
  await axiosInstance.delete(
    `/auth/operators/${encodeURIComponent(operatorId)}`
  )
}
