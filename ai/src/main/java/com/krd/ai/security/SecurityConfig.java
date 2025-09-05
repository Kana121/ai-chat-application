package com.krd.ai.security;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import com.krd.ai.filter.JWTTokenValidatorFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.password.CompromisedPasswordChecker;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.password.HaveIBeenPwnedRestApiPasswordChecker;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import static org.springframework.security.config.Customizer.withDefaults;
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

	private final List<String> publicPaths;

	@Bean
	SecurityFilterChain defaultSecurityFilterChain(HttpSecurity http)
			throws Exception {
		// Convert public paths to Ant-style patterns
		String[] publicPathPatterns = publicPaths.toArray(new String[0]);
		
		return http
				.csrf(csrf -> csrf
					.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
					.csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler())
					.ignoringRequestMatchers(
						"/api/chat/**",
						"/api/v1/chat/**",
						"/api/v1/auth/**",
						"/error"
					)
				)
				.cors(corsConfig -> corsConfig.configurationSource(corsConfigurationSource()))
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests((requests) -> {
							publicPaths.forEach(path ->
									requests.requestMatchers(path).permitAll());
							requests.requestMatchers("/api/v1/admin/**").hasRole("ADMIN");
							requests.requestMatchers("/eazystore/actuator/**").hasRole("OPS_ENG");
							requests.requestMatchers("/swagger-ui.html", "/swagger-ui/**",
									"/v3/api-docs/**").hasAnyRole("DEV_ENG","QA_ENG");
							requests.anyRequest().hasAnyRole("USER", "ADMIN");
						}
				)
				.addFilterBefore(new JWTTokenValidatorFilter(publicPaths), BasicAuthenticationFilter.class)
				.formLogin(withDefaults())
				.httpBasic(withDefaults()).build();
	}


	@Bean
	public AuthenticationManager authenticationManager(
			AuthenticationProvider authenticationProvider) {
		var providerManager = new ProviderManager(authenticationProvider);
		return providerManager;
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	public CompromisedPasswordChecker compromisedPasswordChecker() {
		return new HaveIBeenPwnedRestApiPasswordChecker();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		config.setAllowedOrigins(Arrays.asList("http://localhost:5173"));
		config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "X-XSRF-TOKEN"));
		config.setExposedHeaders(Arrays.asList("X-XSRF-TOKEN"));
		config.setAllowCredentials(true);
		config.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}

}