package com.krd.ai.repository;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.krd.ai.entity.Role;

public interface RoleRepository extends JpaRepository<Role, Long>{
	  Optional<Role> findByName(String name);
}
