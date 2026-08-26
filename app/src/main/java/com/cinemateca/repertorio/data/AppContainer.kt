package com.cinemateca.repertorio.data

import android.content.Context
import com.cinemateca.repertorio.BuildConfig
import com.cinemateca.repertorio.data.local.RepertorioDatabase
import com.cinemateca.repertorio.data.remote.GoogleBooksApi
import com.cinemateca.repertorio.data.remote.OpenLibraryApi
import com.cinemateca.repertorio.data.remote.RemoteCatalog
import com.cinemateca.repertorio.data.remote.TmdbApi
import com.cinemateca.repertorio.domain.RepertorioRepository
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory

/**
 * Fiação do app, montada à mão.
 *
 * São poucas dependências e um grafo raso; Hilt seria mais cerimônia do que
 * ganho. Se o projeto crescer para múltiplos módulos ou muitos ViewModels, é
 * aqui que a troca acontece — nada mais precisa mudar.
 *
 * Tudo é `by lazy`: nada de rede nem de banco no arranque do processo.
 */
class AppContainer(context: Context) {

    private val appContext = context.applicationContext

    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
    }

    private val tmdbKey: String get() = BuildConfig.TMDB_API_KEY
    private val googleBooksKey: String get() = BuildConfig.GOOGLE_BOOKS_API_KEY

    /** As chaves entram em toda requisição, em vez de método a método. */
    private fun queryKeyInterceptor(name: String, value: () -> String) = Interceptor { chain ->
        val request = chain.request()
        val url: HttpUrl = request.url.newBuilder()
            .addQueryParameter(name, value())
            .build()
        chain.proceed(request.newBuilder().url(url).build())
    }

    /**
     * O Google Books responde 503 `backendFailed` de vez em quando, sem motivo e
     * sem persistir — na chamada seguinte volta 200. Duas tentativas extras
     * resolvem sem que a tela precise saber que houve tropeço.
     */
    private val retryOnServerError = Interceptor { chain ->
        var response = chain.proceed(chain.request())
        var tentativa = 0
        while (response.code >= 500 && tentativa < MAX_RETRIES) {
            response.close()
            tentativa++
            response = chain.proceed(chain.request())
        }
        response
    }

    private val baseClient by lazy { OkHttpClient.Builder().build() }

    private val tmdbClient by lazy {
        baseClient.newBuilder()
            .addInterceptor(queryKeyInterceptor("api_key") { tmdbKey })
            .build()
    }

    private val googleBooksClient by lazy {
        baseClient.newBuilder()
            .addInterceptor(queryKeyInterceptor("key") { googleBooksKey })
            .addInterceptor(retryOnServerError)
            .build()
    }

    private val converter by lazy { json.asConverterFactory("application/json".toMediaType()) }

    private val googleBooksApi: GoogleBooksApi by lazy {
        Retrofit.Builder()
            .baseUrl(GoogleBooksApi.BASE_URL)
            .client(googleBooksClient)
            .addConverterFactory(converter)
            .build()
            .create(GoogleBooksApi::class.java)
    }

    private val openLibraryApi: OpenLibraryApi by lazy {
        Retrofit.Builder()
            .baseUrl(OpenLibraryApi.BASE_URL)
            .client(baseClient)
            .addConverterFactory(converter)
            .build()
            .create(OpenLibraryApi::class.java)
    }

    private val tmdbApi: TmdbApi by lazy {
        Retrofit.Builder()
            .baseUrl(TmdbApi.BASE_URL)
            .client(tmdbClient)
            .addConverterFactory(converter)
            .build()
            .create(TmdbApi::class.java)
    }

    private val database by lazy { RepertorioDatabase.build(appContext) }

    val repository: RepertorioRepository by lazy {
        LiveRepertorioRepository(
            dao = database.dao(),
            remote = RemoteCatalog(
                googleBooks = googleBooksApi,
                openLibrary = openLibraryApi,
                tmdb = tmdbApi,
                googleBooksEnabled = googleBooksKey.isNotBlank(),
                tmdbEnabled = tmdbKey.isNotBlank(),
            ),
        )
    }

    private companion object {
        const val MAX_RETRIES = 2
    }
}
