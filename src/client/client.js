import {
  ApolloClient,
  InMemoryCache,
  HttpLink,
  ApolloLink,
  Observable,
} from "@apollo/client";
import { CombinedGraphQLErrors, ServerError } from "@apollo/client/errors";
import { onError } from "@apollo/client/link/error";
import { catchError, from, mergeMap, throwError } from "rxjs";

import { GRAPHQL_BASE_URL } from "@env";
import localStore from "../utils/localStore";
import { refreshAccessToken } from "./refreshAccessToken";

const httpLink = new HttpLink({
  uri: GRAPHQL_BASE_URL,
});

const authLink = new ApolloLink((operation, forward) => {
  return new Observable((observer) => {
    let handle;

    Promise.resolve(localStore.getToken())
      .then((token) => {
        // Set the headers
        operation.setContext({
          headers: {
            ...operation.getContext().headers,
            authorization: token ? `JWT ${token}` : "",
          },
        });
      })
      .then(() => {
        // Forward the operation
        handle = forward(operation).subscribe({
          next: observer.next.bind(observer),
          error: observer.error.bind(observer),
          complete: observer.complete.bind(observer),
        });
      })
      .catch((error) => {
        // Handle errors in token retrieval
        observer.error(error);
      });

    // Cleanup function
    return () => {
      if (handle) handle.unsubscribe();
    };
  });
});

const EXPIRED = /Signature has expired|JWTExpired|ExpiredSignatureError/;

const isTokenExpired = (error) => {
  if (CombinedGraphQLErrors.is(error)) {
    return error.errors.some(
      ({ message, extensions }) =>
        EXPIRED.test(message) || EXPIRED.test(extensions?.exception?.code),
    );
  }
  // Non-2xx responses arrive as a ServerError with the raw body.
  return (
    ServerError.is(error) &&
    (error.statusCode === 401 || EXPIRED.test(error.bodyText))
  );
};

// Refresh once and replay. The replay goes back through authLink, which reads
// the new token from storage, and skips this link, so it can't loop.
const errorLink = onError(({ error, operation, forward }) => {
  if (!isTokenExpired(error)) return;
  return from(refreshAccessToken()).pipe(
    catchError(() => throwError(() => error)),
    mergeMap(() => forward(operation)),
  );
});

export const client = new ApolloClient({
  link: ApolloLink.from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
});
