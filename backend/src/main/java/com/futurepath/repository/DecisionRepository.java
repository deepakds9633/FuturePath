package com.futurepath.repository;

import com.futurepath.model.Decision;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository interface for MongoDB CRUD operations on Decision documents.
 * Extends MongoRepository to get built-in save, findAll, findById, etc.
 */
@Repository
public interface DecisionRepository extends MongoRepository<Decision, String> {

    /**
     * Find all decisions ordered by creation time descending (latest first).
     */
    List<Decision> findAllByOrderByCreatedAtDesc();
}
