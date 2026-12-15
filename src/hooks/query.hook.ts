import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { AxiosRequestConfig, AxiosResponse } from "axios";
import AxiosInstance from "@/lib/axiosInstance";

/** Options for mutation hooks */
interface UseMutateOptions<TResponse> {
  queryKey?: any[] | readonly any[];
  invalidateKeys?: QueryKey[];
  onSuccess?: (data: TResponse) => void;
  onError?: (error: any) => void;
  headers?: Record<string, string>;
}

/** Options for fetch hooks */
interface UseFetchOptions<TData> {
  queryKey?: any[] | readonly any[];
  enabled?: boolean; // control automatic fetching
  headers?: Record<string, string>;
  staleTime?: number; // cache duration
  params?: Record<string, any>;
  retry?:
    | boolean
    | number
    | ((failureCount: number, error: unknown) => boolean);
}

/**
 * Universal mutate hook for POST, PUT, PATCH, DELETE requests.
 * @example const { mutate, isPending } = useMutate('/auth/login', 'post', { onSuccess, onError });
 */
export const useMutate = <TPayload = any, TResponse = TPayload>(
  urlOrFn: string | ((payload: TPayload) => string),
  method: AxiosRequestConfig["method"],
  options?: UseMutateOptions<TResponse>,
) => {
  const queryClient = useQueryClient();

  const mutation = useMutation<TResponse, unknown, TPayload>({
    mutationFn: async (payload: TPayload) => {
      const url = typeof urlOrFn === "function" ? urlOrFn(payload) : urlOrFn;
      const res: AxiosResponse<TResponse> =
        await AxiosInstance.request<TResponse>({
          url,
          method,
          data: payload,
          headers: {
            ...(options?.headers || {}),
          },
        });
      return res.data;
    },
    onSuccess: (data) => {
      if (options?.invalidateKeys) {
        options.invalidateKeys.forEach((key) => {
          queryClient.invalidateQueries({ queryKey: key });
        });
      } else if (options?.queryKey) {
        queryClient.invalidateQueries({ queryKey: options.queryKey });
      }
      options?.onSuccess?.(data);
    },
    onError: options?.onError,
  });

  return mutation;
};

/**
 * Universal fetch hook for GET requests.
 * @example const { data, isLoading } = useFetch('/accounts', { queryKey: ['accounts'] });
 */
export const useFetch = <TData = any>(
  urlOrFn: string | (() => string),
  options?: UseFetchOptions<TData>,
) => {
  const queryClient = useQueryClient();
  const queryKey = options?.queryKey || [urlOrFn];

  const query = useQuery<TData>({
    queryKey,
    queryFn: async () => {
      const url = typeof urlOrFn === "function" ? urlOrFn() : urlOrFn;
      const res: AxiosResponse = await AxiosInstance({
        url,
        method: "get",
        params: options?.params,
        headers: {
          ...(options?.headers || {}),
        },
      });
      return res.data;
    },
    enabled: options?.enabled ?? true,
    staleTime: options?.staleTime ?? 1000 * 60, // 1 minute by default
    retry: options?.retry,
  });

  return { ...query, queryClient };
};

/**
 * Universal infinite fetch hook for GET requests with pagination.
 * @example const { data, fetchNextPage, hasNextPage } = useInfiniteFetch('/purchases', { queryKey: ['purchases'] });
 */
export const useInfiniteFetch = <TData = any>(
  urlOrFn: string | (() => string),
  options?: UseFetchOptions<TData>,
) => {
  const queryClient = useQueryClient();
  const queryKey = options?.queryKey || [urlOrFn];

  const query = useInfiniteQuery({
    queryKey,
    queryFn: async ({ pageParam = 1 }) => {
      const url = typeof urlOrFn === "function" ? urlOrFn() : urlOrFn;
      const res: AxiosResponse = await AxiosInstance({
        url,
        method: "get",
        params: {
          ...options?.params,
          page: pageParam,
          limit: options?.params?.limit || 10,
        },
        headers: {
          ...(options?.headers || {}),
        },
      });
      return res.data;
    },
    getNextPageParam: (lastPage: any) => {
      const meta = lastPage?.meta;
      if (meta?.hasNextPage) {
        return meta.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
    enabled: options?.enabled ?? true,
    staleTime: options?.staleTime ?? 1000 * 60, // 1 minute by default
  });

  return { ...query, queryClient };
};
