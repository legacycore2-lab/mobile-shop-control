// src/hooks/useDebts.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { debtsService, type DebtFormData } from '@/services/debts.service'
import { buildStatement } from '@/services/debtStatement.service'
import type { Debt, DebtDirection } from '@/types/debts'

const KEY = ['debts'] as const

export function useDebtOverview() {
  return useQuery({ queryKey: KEY, queryFn: debtsService.getOverview })
}

export function useDebtStatement(debtId: string) {
  return useQuery({
    queryKey: KEY,
    queryFn:  debtsService.getOverview,
    select:   overview => buildStatement(overview, debtId),
  })
}

function useDebtMutation<T>(mutationFn: (vars: T) => Promise<void>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useSaveDebt() {
  return useDebtMutation(({ direction, debt, form }: {
    direction: DebtDirection; debt: Debt | null; form: DebtFormData
  }) => debt ? debtsService.update(debt, form) : debtsService.create(direction, form))
}

export function usePayDebt() {
  return useDebtMutation(({ debt, amount, paidOn }: { debt: Debt; amount: string; paidOn: string }) =>
    debtsService.pay(debt, amount, paidOn))
}

export function useDeleteDebt() {
  return useDebtMutation((id: string) => debtsService.remove(id))
}
