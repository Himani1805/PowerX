import { apiSlice } from '../../app/api/apiSlice';

export const analyticsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getLeadStatusStats: builder.query({
      query: () => '/dashboard/status',
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),
    getLeadOwnerStats: builder.query({
      query: () => '/dashboard/owner',
      providesTags: [{ type: 'Leads', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetLeadStatusStatsQuery,
  useGetLeadOwnerStatsQuery
} = analyticsApiSlice;
