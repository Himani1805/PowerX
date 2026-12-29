import { apiSlice } from '../../app/api/apiSlice';

export const activitiesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // All activities the user can access, loaded once and shared by every page
    getAllActivities: builder.query({
      query: () => '/activities',
      providesTags: ['Activities'],
    }),

    // Fallback for a single lead
    getActivities: builder.query({
      query: (leadId) => ({
        url: `/leads/${leadId}/activities`,
        method: 'GET',
      }),
      providesTags: (result, error, leadId) => [{ type: 'Activities', id: Number(leadId) }],
    }),

    createActivity: builder.mutation({
      query: ({ leadId, type, content }) => ({
        url: `/leads/${leadId}/activities`,
        method: 'POST',
        body: { type, content },
      }),
      async onQueryStarted({ leadId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const activity = data.data.activity;
          const prepend = (draft) => { draft.data.activities.unshift(activity); };
          dispatch(activitiesApiSlice.util.updateQueryData('getAllActivities', undefined, prepend));
          dispatch(activitiesApiSlice.util.updateQueryData('getActivities', Number(leadId), prepend));
        } catch {
          // The caller shows the error.
        }
      },
    }),
  }),
});

export const {
  useGetAllActivitiesQuery,
  useGetActivitiesQuery,
  useCreateActivityMutation
} = activitiesApiSlice;
