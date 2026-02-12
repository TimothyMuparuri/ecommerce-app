import { Pool } from "pg";
import { RepositoryFactory } from "../repositories/RepositoryFactory";
import {
  UserRepository,
  CategoryRepository,
  ProductRepository,
  OrderRepository,
  CartRepository,
} from "../repositories";

// Mock the pg Pool for testing
jest.mock("pg", () => ({
  Pool: jest.fn().mockImplementation(() => ({
    connect: jest.fn(),
    query: jest.fn(),
    end: jest.fn(),
  })),
}));

describe("Repository Structure Tests", () => {
  let mockPool: jest.Mocked<Pool>;
  let repositoryFactory: RepositoryFactory;

  beforeEach(() => {
    mockPool = new Pool() as jest.Mocked<Pool>;
    repositoryFactory = new RepositoryFactory(mockPool);
  });

  describe("RepositoryFactory", () => {
    test("should create UserRepository instance", () => {
      const userRepo = repositoryFactory.getUserRepository();
      expect(userRepo).toBeInstanceOf(UserRepository);
    });

    test("should create CategoryRepository instance", () => {
      const categoryRepo = repositoryFactory.getCategoryRepository();
      expect(categoryRepo).toBeInstanceOf(CategoryRepository);
    });

    test("should create ProductRepository instance", () => {
      const productRepo = repositoryFactory.getProductRepository();
      expect(productRepo).toBeInstanceOf(ProductRepository);
    });

    test("should create OrderRepository instance", () => {
      const orderRepo = repositoryFactory.getOrderRepository();
      expect(orderRepo).toBeInstanceOf(OrderRepository);
    });

    test("should create CartRepository instance", () => {
      const cartRepo = repositoryFactory.getCartRepository();
      expect(cartRepo).toBeInstanceOf(CartRepository);
    });

    test("should return same instance on multiple calls (singleton pattern)", () => {
      const userRepo1 = repositoryFactory.getUserRepository();
      const userRepo2 = repositoryFactory.getUserRepository();
      expect(userRepo1).toBe(userRepo2);
    });
  });

  describe("Repository Interfaces", () => {
    test("UserRepository should have required methods", () => {
      const userRepo = repositoryFactory.getUserRepository();
      expect(typeof userRepo.findById).toBe("function");
      expect(typeof userRepo.findByEmail).toBe("function");
      expect(typeof userRepo.findAll).toBe("function");
      expect(typeof userRepo.create).toBe("function");
      expect(typeof userRepo.update).toBe("function");
      expect(typeof userRepo.delete).toBe("function");
    });

    test("CategoryRepository should have required methods", () => {
      const categoryRepo = repositoryFactory.getCategoryRepository();
      expect(typeof categoryRepo.findById).toBe("function");
      expect(typeof categoryRepo.findBySlug).toBe("function");
      expect(typeof categoryRepo.findCategoryHierarchy).toBe("function");
      expect(typeof categoryRepo.create).toBe("function");
      expect(typeof categoryRepo.update).toBe("function");
      expect(typeof categoryRepo.delete).toBe("function");
    });

    test("ProductRepository should have required methods", () => {
      const productRepo = repositoryFactory.getProductRepository();
      expect(typeof productRepo.findById).toBe("function");
      expect(typeof productRepo.findBySlug).toBe("function");
      expect(typeof productRepo.findBySku).toBe("function");
      expect(typeof productRepo.findWithFilters).toBe("function");
      expect(typeof productRepo.searchProducts).toBe("function");
      expect(typeof productRepo.create).toBe("function");
      expect(typeof productRepo.update).toBe("function");
      expect(typeof productRepo.delete).toBe("function");
    });

    test("OrderRepository should have required methods", () => {
      const orderRepo = repositoryFactory.getOrderRepository();
      expect(typeof orderRepo.findById).toBe("function");
      expect(typeof orderRepo.findByOrderNumber).toBe("function");
      expect(typeof orderRepo.findWithItems).toBe("function");
      expect(typeof orderRepo.createOrderWithItems).toBe("function");
      expect(typeof orderRepo.create).toBe("function");
      expect(typeof orderRepo.update).toBe("function");
      expect(typeof orderRepo.delete).toBe("function");
    });

    test("CartRepository should have required methods", () => {
      const cartRepo = repositoryFactory.getCartRepository();
      expect(typeof cartRepo.findById).toBe("function");
      expect(typeof cartRepo.getCartWithProducts).toBe("function");
      expect(typeof cartRepo.getCartSummary).toBe("function");
      expect(typeof cartRepo.addOrUpdateItem).toBe("function");
      expect(typeof cartRepo.clearCart).toBe("function");
      expect(typeof cartRepo.create).toBe("function");
      expect(typeof cartRepo.update).toBe("function");
      expect(typeof cartRepo.delete).toBe("function");
    });
  });

  describe("Repository Method Signatures", () => {
    test("should have consistent base repository methods", () => {
      const repositories = [
        repositoryFactory.getUserRepository(),
        repositoryFactory.getCategoryRepository(),
        repositoryFactory.getProductRepository(),
        repositoryFactory.getOrderRepository(),
        repositoryFactory.getCartRepository(),
      ];

      repositories.forEach((repo) => {
        expect(typeof repo.findById).toBe("function");
        expect(typeof repo.findAll).toBe("function");
        expect(typeof repo.create).toBe("function");
        expect(typeof repo.update).toBe("function");
        expect(typeof repo.delete).toBe("function");
        expect(typeof repo.count).toBe("function");
      });
    });
  });
});
